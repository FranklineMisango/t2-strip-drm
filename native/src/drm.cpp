#include "drm.h"
#include <xf86drm.h>
#include <xf86drmMode.h>
#include <drm.h>
#include <fcntl.h>
#include <unistd.h>
#include <sys/mman.h>
#include <algorithm>
#include <chrono>
#include <cstdio>
#include <cstdlib>
#include <cstring>
#include <stdexcept>

DrmDevice::DrmDevice(const std::string& path) {
  fd_ = open(path.c_str(), O_RDWR | O_CLOEXEC);
  if (fd_ < 0)
    throw std::runtime_error("Cannot open DRM device " + path +
                             " — are you in the 'video' group or running as root?");
}

DrmDevice::~DrmDevice() {
  if (flush_thread_.joinable()) {
    {
      std::lock_guard<std::mutex> lk(mtx_);
      stop_thread_ = true;
    }
    cv_.notify_one();
    flush_thread_.join();
  }
  if (map_ && map_ != MAP_FAILED) munmap(map_, map_size_);
  if (fb_id_)   drmModeRmFB(fd_, fb_id_);
  if (handle_) {
    drm_mode_destroy_dumb dreq{};
    dreq.handle = handle_;
    drmIoctl(fd_, DRM_IOCTL_MODE_DESTROY_DUMB, &dreq);
  }
  if (fd_ >= 0) close(fd_);
}

void DrmDevice::setup() {
  drmModeRes* res = drmModeGetResources(fd_);
  if (!res) throw std::runtime_error("drmModeGetResources failed");

  // --- Find a connected connector with at least one mode ---
  drmModeConnector* conn = nullptr;
  for (int i = 0; i < res->count_connectors; ++i) {
    auto* c = drmModeGetConnector(fd_, res->connectors[i]);
    if (c && c->connection == DRM_MODE_CONNECTED && c->count_modes > 0) {
      conn = c;
      break;
    }
    drmModeFreeConnector(c);
  }
  if (!conn) {
    drmModeFreeResources(res);
    throw std::runtime_error("No connected display found on " + std::to_string(fd_));
  }

  conn_id_   = conn->connector_id;
  mode_      = conn->modes[0];
  fb_width_  = mode_.hdisplay;
  fb_height_ = mode_.vdisplay;

  // Detect panel orientation: values 2 (Left Side Up) and 3 (Right Side Up)
  // mean the panel is physically rotated 90°; swap logical width/height.
  for (int i = 0; i < conn->count_props; ++i) {
    drmModePropertyRes* prop = drmModeGetProperty(fd_, conn->props[i]);
    if (!prop) continue;
    if (std::string(prop->name) == "panel orientation" && prop->count_enums > 0) {
      uint64_t val = conn->prop_values[i];
      rotate90_ = (val == 2 || val == 3);
    }
    drmModeFreeProperty(prop);
  }

  // --- Find a usable CRTC ---
  // Prefer the one already attached to this connector's encoder.
  if (conn->encoder_id) {
    auto* enc = drmModeGetEncoder(fd_, conn->encoder_id);
    if (enc) {
      crtc_id_ = enc->crtc_id;
      drmModeFreeEncoder(enc);
    }
  }

  // Otherwise scan all encoders for a CRTC that can drive this connector.
  if (!crtc_id_) {
    for (int i = 0; i < conn->count_encoders && !crtc_id_; ++i) {
      auto* enc = drmModeGetEncoder(fd_, conn->encoders[i]);
      if (!enc) continue;
      for (int j = 0; j < res->count_crtcs && !crtc_id_; ++j) {
        if (enc->possible_crtcs & (1u << j))
          crtc_id_ = res->crtcs[j];
      }
      drmModeFreeEncoder(enc);
    }
  }

  drmModeFreeConnector(conn);
  drmModeFreeResources(res);

  if (!crtc_id_)
    throw std::runtime_error("No suitable CRTC found");

  // --- Allocate a dumb buffer (CPU-accessible, no GBM needed) ---
  drm_mode_create_dumb creq{};
  creq.width  = fb_width_;
  creq.height = fb_height_;
  creq.bpp    = 32;
  if (drmIoctl(fd_, DRM_IOCTL_MODE_CREATE_DUMB, &creq) < 0)
    throw std::runtime_error("DRM_IOCTL_MODE_CREATE_DUMB failed");

  handle_   = creq.handle;
  stride_   = creq.pitch;
  map_size_ = creq.size;

  // --- Register it as a KMS framebuffer (XRGB8888) ---
  if (drmModeAddFB(fd_, fb_width_, fb_height_, 24, 32, stride_, handle_, &fb_id_) < 0)
    throw std::runtime_error("drmModeAddFB failed");

  // --- Map into user-space for CPU access ---
  drm_mode_map_dumb mreq{};
  mreq.handle = handle_;
  if (drmIoctl(fd_, DRM_IOCTL_MODE_MAP_DUMB, &mreq) < 0)
    throw std::runtime_error("DRM_IOCTL_MODE_MAP_DUMB failed");

  map_ = static_cast<uint8_t*>(
    mmap(nullptr, map_size_, PROT_READ | PROT_WRITE, MAP_SHARED, fd_, mreq.offset));
  if (map_ == MAP_FAILED) {
    map_ = nullptr;
    throw std::runtime_error("mmap of dumb buffer failed");
  }

  // Allocate cached RAM buffers for non-blocking triple-buffered presentation.
  back_buf_.assign(static_cast<size_t>(map_size_), 0);
  stage_buf_.assign(static_cast<size_t>(map_size_), 0);
  tx_buf_.assign(static_cast<size_t>(map_size_), 0);

  // Clear to black before first scanout
  memset(map_, 0, map_size_);

  // --- Activate the display ---
  if (drmModeSetCrtc(fd_, crtc_id_, fb_id_, 0, 0, &conn_id_, 1, &mode_) < 0)
    throw std::runtime_error("drmModeSetCrtc failed — display may be in use by a compositor");

  // Start the dedicated background flush thread.
  flush_thread_ = std::thread(&DrmDevice::flushLoop, this);
}

void DrmDevice::dirty(const drmModeClip* clips, uint32_t count) {
  if (!map_ || back_buf_.empty()) return;

  {
    std::lock_guard<std::mutex> lk(mtx_);
    // Fast RAM-to-RAM snapshot (~480 KB takes <0.05ms in cached memory).
    memcpy(stage_buf_.data(), back_buf_.data(), static_cast<size_t>(map_size_));

    if (!clips || count == 0 || pending_full_) {
      pending_full_ = true;
      pending_clips_.clear();
    } else {
      // Merge new damage clips with any un-flushed clips so coalesced frames
      // never drop a dirty region. Collapse to a single bounding clip if > 1
      // to keep appletbdrm's USB transfer contiguous.
      uint16_t x1 = clips[0].x1, y1 = clips[0].y1;
      uint16_t x2 = clips[0].x2, y2 = clips[0].y2;
      for (uint32_t i = 1; i < count; ++i) {
        x1 = std::min(x1, clips[i].x1);
        y1 = std::min(y1, clips[i].y1);
        x2 = std::max(x2, clips[i].x2);
        y2 = std::max(y2, clips[i].y2);
      }
      if (!pending_clips_.empty()) {
        const auto& prev = pending_clips_[0];
        x1 = std::min(x1, prev.x1);
        y1 = std::min(y1, prev.y1);
        x2 = std::max(x2, prev.x2);
        y2 = std::max(y2, prev.y2);
        pending_clips_[0] = drmModeClip{ x1, y1, x2, y2 };
      } else {
        pending_clips_.push_back(drmModeClip{ x1, y1, x2, y2 });
      }
    }
    has_pending_ = true;
  }
  cv_.notify_one();
}

void DrmDevice::flushToHardware(const uint8_t* src, const drmModeClip* clips, uint32_t count) {
  if (clips && count > 0) {
    // Copy only the affected scanlines into the dumb buffer mmap.
    for (uint32_t i = 0; i < count; ++i) {
      const uint32_t y1 = std::min<uint32_t>(clips[i].y1, fb_height_);
      const uint32_t y2 = std::min<uint32_t>(clips[i].y2, fb_height_);
      if (y2 > y1) {
        const size_t offset = static_cast<size_t>(y1) * stride_;
        const size_t bytes  = static_cast<size_t>(y2 - y1) * stride_;
        memcpy(map_ + offset, src + offset, bytes);
      }
    }
    if (drmModeDirtyFB(fd_, fb_id_, const_cast<drmModeClip*>(clips), count) == 0)
      return;
  }

  // Whole-frame path (or fallback if driver lacks partial DirtyFB support).
  memcpy(map_, src, static_cast<size_t>(map_size_));
  if (drmModeDirtyFB(fd_, fb_id_, nullptr, 0) == 0)
    return;

  // Fallback: re-issue SetCrtc, which forces the driver's update callback.
  drmModeSetCrtc(fd_, crtc_id_, fb_id_, 0, 0, &conn_id_, 1, &mode_);
}

void DrmDevice::flushLoop() {
  static const bool prof = std::getenv("REACT_DRM_PROFILE") != nullptr;
  double acc = 0.0;
  int n = 0;

  for (;;) {
    bool full = true;
    std::vector<drmModeClip> local_clips;

    {
      std::unique_lock<std::mutex> lk(mtx_);
      cv_.wait(lk, [this] { return has_pending_ || stop_thread_; });
      if (stop_thread_) break;

      // O(1) swap: release the lock immediately so the main thread can keep
      // rendering while we push pixels over USB.
      stage_buf_.swap(tx_buf_);
      full = pending_full_;
      if (!full) local_clips = std::move(pending_clips_);
      pending_clips_.clear();
      pending_full_ = false;
      has_pending_  = false;
    }

    const drmModeClip* cp = (full || local_clips.empty()) ? nullptr : local_clips.data();
    const uint32_t cn     = (full || local_clips.empty()) ? 0 : static_cast<uint32_t>(local_clips.size());

    if (prof) {
      auto t0 = std::chrono::steady_clock::now();
      flushToHardware(tx_buf_.data(), cp, cn);
      acc += std::chrono::duration<double, std::milli>(std::chrono::steady_clock::now() - t0).count();
      if (++n >= 30) {
        fprintf(stderr, "[native] async drm flush avg/frame: %.2fms\n", acc / n);
        acc = 0.0;
        n = 0;
      }
    } else {
      flushToHardware(tx_buf_.data(), cp, cn);
    }
  }
}
