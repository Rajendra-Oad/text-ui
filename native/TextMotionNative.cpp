#include "TextMotionNative.h"
#include <algorithm>
#include <cmath>
#include <cstring>

static PF_Err About(PF_InData*, PF_OutData* out_data, PF_ParamDef*[], PF_LayerDef*) {
    std::strncpy(out_data->return_msg, "Text Motion Native 0.2.0\rFade Up raster-layer animation.", PF_MAX_EFFECT_MSG_LEN);
    out_data->return_msg[PF_MAX_EFFECT_MSG_LEN] = 0;
    return PF_Err_NONE;
}
static PF_Err GlobalSetup(PF_InData*, PF_OutData* out_data, PF_ParamDef*[], PF_LayerDef*) {
    out_data->my_version = PF_VERSION(0, 2, 0, PF_Stage_DEVELOP, 1);
    out_data->out_flags = PF_OutFlag_DEEP_COLOR_AWARE;
    out_data->out_flags2 = PF_OutFlag2_I_AM_THREADSAFE;
    return PF_Err_NONE;
}
static PF_Err ParamsSetup(PF_InData* in_data, PF_OutData* out_data, PF_ParamDef*[], PF_LayerDef*) {
    PF_ParamDef def;
    AEFX_CLR_STRUCT(def);
    PF_ADD_FLOAT_SLIDERX("Animation Progress", 0, 100, 0, 100, 100, PF_Precision_INTEGER, 0, 0, TM_PROGRESS_ID);
    PF_ADD_FLOAT_SLIDERX("Vertical Distance", -2000, 2000, -500, 500, 80, PF_Precision_INTEGER, 0, 0, TM_DISTANCE_ID);
    PF_ADD_FLOAT_SLIDERX("Opacity", 0, 100, 0, 100, 100, PF_Precision_INTEGER, 0, 0, TM_OPACITY_ID);
    PF_ADD_FLOAT_SLIDERX("Duration (frames)", 1, 1000, 1, 120, 20, PF_Precision_INTEGER, 0, 0, TM_DURATION_ID);
    PF_ADD_FLOAT_SLIDERX("Start Delay (frames)", 0, 1000, 0, 120, 0, PF_Precision_INTEGER, 0, 0, TM_DELAY_ID);
    PF_ADD_POPUP("Easing", 3, 2, "Linear|Ease Out|Smoothstep", TM_EASING_ID);
    PF_ADD_POPUP("Direction", 2, 1, "Up|Down", TM_DIRECTION_ID);
    out_data->num_params = TM_NUM_PARAMS;
    return PF_Err_NONE;
}
template <typename Pixel>
static void RenderPixels(const PF_LayerDef& input, PF_LayerDef* output, const textmotion::FadeUpState& state) {
    const int width = output->width > 0 ? static_cast<int>(output->width) : 0;
    const int height = output->height > 0 ? static_cast<int>(output->height) : 0;
    const int sourceWidth = input.width > 0 ? static_cast<int>(input.width) : 0;
    const int sourceHeight = input.height > 0 ? static_cast<int>(input.height) : 0;
    const auto* source = reinterpret_cast<const unsigned char*>(input.data);
    auto* destination = reinterpret_cast<unsigned char*>(output->data);
    const int offset = static_cast<int>(std::llround(state.offset));
    for (int y = 0; y < height; ++y) {
        auto* destinationRow = destination + static_cast<std::size_t>(y) * output->rowbytes;
        std::memset(destinationRow, 0, static_cast<std::size_t>(output->rowbytes));
        const int sourceY = y - offset;
        if (sourceY < 0 || sourceY >= sourceHeight || source == nullptr) continue;
        const auto* sourceRow = source + static_cast<std::size_t>(sourceY) * input.rowbytes;
        for (int x = 0; x < width && x < sourceWidth; ++x) {
            const auto* sourcePixel = reinterpret_cast<const Pixel*>(sourceRow) + x;
            auto* destinationPixel = reinterpret_cast<Pixel*>(destinationRow) + x;
            *destinationPixel = *sourcePixel;
            destinationPixel->alpha = static_cast<decltype(destinationPixel->alpha)>(destinationPixel->alpha * state.opacity);
            destinationPixel->red = static_cast<decltype(destinationPixel->red)>(destinationPixel->red * state.opacity);
            destinationPixel->green = static_cast<decltype(destinationPixel->green)>(destinationPixel->green * state.opacity);
            destinationPixel->blue = static_cast<decltype(destinationPixel->blue)>(destinationPixel->blue * state.opacity);
        }
    }
}
static PF_Err Render(PF_InData* in_data, PF_OutData*, PF_ParamDef* params[], PF_LayerDef* output) {
    if (!in_data || !params || !output || !output->data || !params[TM_INPUT]) return PF_Err_INTERNAL_STRUCT_DAMAGED;
    const PF_LayerDef& input = params[TM_INPUT]->u.ld;
    if (!input.data || in_data->time_step <= 0) return PF_Err_INTERNAL_STRUCT_DAMAGED;
    const double frame = static_cast<double>(in_data->current_time) / static_cast<double>(in_data->time_step);
    const auto state = textmotion::CalculateFadeUp(frame, params[TM_PROGRESS]->u.fs_d.value / 100.0,
        params[TM_DISTANCE]->u.fs_d.value, params[TM_OPACITY]->u.fs_d.value / 100.0,
        params[TM_DURATION]->u.fs_d.value, params[TM_DELAY]->u.fs_d.value,
        params[TM_EASING]->u.pd.value, params[TM_DIRECTION]->u.pd.value);
    if (PF_WORLD_IS_DEEP(output)) RenderPixels<PF_Pixel16>(input, output, state);
    else RenderPixels<PF_Pixel8>(input, output, state);
    return PF_Err_NONE;
}
extern "C" DllExport PF_Err PluginDataEntryFunction2(PF_PluginDataPtr inPtr, PF_PluginDataCB2 callback, SPBasicSuite*, const char*, const char*) {
    PF_Err result = PF_Err_INVALID_CALLBACK;
    PF_REGISTER_EFFECT_EXT2(inPtr, callback, "Text Motion Native", "TextMotionNative.FadeUp", "TextMotion Native", AE_RESERVED_INFO, "EffectMain", "https://github.com/textmotionnative/textmotionnative");
    return result;
}
PF_Err EffectMain(PF_Cmd cmd, PF_InData* in_data, PF_OutData* out_data, PF_ParamDef* params[], PF_LayerDef* output, void*) {
    try {
        switch (cmd) {
            case PF_Cmd_ABOUT: return About(in_data, out_data, params, output);
            case PF_Cmd_GLOBAL_SETUP: return GlobalSetup(in_data, out_data, params, output);
            case PF_Cmd_PARAMS_SETUP: return ParamsSetup(in_data, out_data, params, output);
            case PF_Cmd_RENDER: return Render(in_data, out_data, params, output);
            default: return PF_Err_NONE;
        }
    } catch (...) { return PF_Err_INTERNAL_STRUCT_DAMAGED; }
}
