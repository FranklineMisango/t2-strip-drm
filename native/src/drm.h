#pragma once
#include <cstdint>
#include <string>
#include <vector>
#include <thread>
#include <mutex>
#include <condition_variable>
#include <xf86drmMode.h>

class DrmDevice {
public:
  explicit DrmDevice(const std::string& path);
  ~DrmDevice();

  // Non-copyable
  DrmDevice(const DrmDevice&) = delete;
  DrmDevice& operator=(const DrmDevice&) = delete;

  // Open + detect mode + allocate framebuffer + start async flush thread
  void setup();

  // CPU-side cached RAM back buffer for CairoRenderer (never blocks on USB
  // and avoids slow read-modify-write against write-combining mmap memory).
  uint8_t*  buffer()       const { return const_cast<uint8_t*>(back_buf_.data()); }
  uint32_t  fb_width()     const { return fb_width_; }
  uint32_t  fb_height()    const { return fb_height_; }
  uint32_t  stride()       const { return stride_; }
  // Logical dimensions exposed to JS (swapped when the panel is rotated 90°).
  uint32_t  width()        const { return rotate90_ ? fb_height_ : fb_width_; }
  uint32_t  height()       const { return rotate90_ ? fb_width_  : fb_height_; }
  bool      rotate90()     const { return rotate90_; }

  // Non-blocking present: snapshots back_buf_ into the staging buffer, merges
  // dirty clips, and wakes the background DRM flush thread. Latest-frame-wins
  // coalescing keeps the JS event loop and touch input completely responsive
  // even while appletbdrm is busy flushing over USB.
  void dirty(const drmModeClip* clips = nullptr, uint32_t count = 0);

private:
  void flushLoop();
  void flushToHardware(const uint8_t* src, const drmModeClip* clips, uint32_t count);

  int       fd_        = -1;
  uint32_t  conn_id_   = 0;
  uint32_t  crtc_id_   = 0;
  uint32_t  fb_id_     = 0;
  uint32_t  handle_    = 0;
  uint32_t  fb_width_  = 0;
  uint32_t  fb_height_ = 0;
  uint32_t  stride_    = 0;
  uint64_t  map_size_  = 0;
  uint8_t*  map_       = nullptr;
  bool      rotate90_  = false;
  drmModeModeInfo mode_{};

  // Triple-buffered RAM pipeline:
  //   back_buf_  — drawn into by CairoRenderer on the main thread
  //   stage_buf_ — latest submitted snapshot (protected by mtx_)
  //   tx_buf_    — owned by flush_thread_ during memcpy→mmap + drmModeDirtyFB
  std::vector<uint8_t> back_buf_;
  std::vector<uint8_t> stage_buf_;
  std::vector<uint8_t> tx_buf_;

  std::mutex               mtx_;
  std::condition_variable  cv_;
  std::thread              flush_thread_;
  bool                     stop_thread_   = false;
  bool                     has_pending_   = false;
  bool                     pending_full_  = false;
  std::vector<drmModeClip> pending_clips_;
};
