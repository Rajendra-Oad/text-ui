#pragma once
#include <algorithm>
#include <cmath>

namespace textmotion {
struct FadeUpState { double progress = 0.0; double offset = 0.0; double opacity = 0.0; };
inline double Clamp01(double value) noexcept { return std::max(0.0, std::min(1.0, value)); }
inline double Ease(double value, int easing) noexcept {
    const double t = Clamp01(value);
    if (easing == 2) { const double inverse = 1.0 - t; return 1.0 - inverse * inverse * inverse; }
    if (easing == 3) return t * t * (3.0 - 2.0 * t);
    return t;
}
inline FadeUpState CalculateFadeUp(double frame, double manualProgress, double distance, double maxOpacity,
                                   double durationFrames, double delayFrames, int easing, int direction) noexcept {
    const double duration = std::max(1.0, durationFrames);
    const double timed = Clamp01((frame - std::max(0.0, delayFrames)) / duration);
    const double controlled = Clamp01(manualProgress) * timed;
    const double eased = Ease(controlled, easing);
    const double signedDistance = direction == 2 ? -std::abs(distance) : std::abs(distance);
    return {eased, (1.0 - eased) * signedDistance, Clamp01(maxOpacity) * eased};
}
}
