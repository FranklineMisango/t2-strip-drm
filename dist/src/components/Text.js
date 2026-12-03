"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.Text = void 0;
const react_1 = __importDefault(require("react"));
exports.Text = react_1.default.forwardRef(function Text(props, ref) {
    return react_1.default.createElement('text', { ...props, ref });
});
