#include <cstdint>

#if defined(_WIN32)
#define TM_EXPORT extern "C" __declspec(dllexport)
#else
#define TM_EXPORT extern "C"
#endif

// This DLL is deliberately host-neutral. It proves that the C++17 build
// pipeline and Windows DLL export path work; it is not an Adobe effect and
// must never be installed into Premiere as one.
TM_EXPORT std::uint32_t TextMotionNativeProbeAbiVersion() noexcept {
    return 1u;
}

TM_EXPORT const char* TextMotionNativeProbeDescription() noexcept {
    return "TextMotionNative native build probe; Adobe SDK required for effect";
}

