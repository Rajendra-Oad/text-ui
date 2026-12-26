#include "FadeUpMath.h"
#include <cassert>
#include <cmath>
static void Near(double actual, double expected) { assert(std::abs(actual - expected) < 1e-9); }
int main() {
    const auto initial = textmotion::CalculateFadeUp(0, 1, 40, 1, 10, 2, 1, 1);
    Near(initial.progress, 0); Near(initial.offset, 40); Near(initial.opacity, 0);
    const auto midpoint = textmotion::CalculateFadeUp(7, 1, 40, 0.8, 10, 2, 1, 1);
    Near(midpoint.progress, 0.5); Near(midpoint.offset, 20); Near(midpoint.opacity, 0.4);
    const auto final = textmotion::CalculateFadeUp(12, 1, 40, 1, 10, 2, 1, 2);
    Near(final.progress, 1); Near(final.offset, 0); Near(final.opacity, 1);
    const auto clamped = textmotion::CalculateFadeUp(-100, 4, -20, 3, 0, -5, 3, 1);
    Near(clamped.progress, 0); Near(clamped.offset, 20); Near(clamped.opacity, 0);
    return 0;
}
