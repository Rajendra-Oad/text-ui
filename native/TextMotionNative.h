#pragma once
typedef unsigned char u_char;
typedef unsigned short u_short;
typedef unsigned short u_int16;
typedef unsigned long u_long;
typedef short int int16;
#define PF_TABLE_BITS 12
#define PF_TABLE_SZ_16 4096
#define PF_DEEP_COLOR_AWARE 1
#include "AEConfig.h"
#ifdef AE_OS_WIN
#include <Windows.h>
#endif
#include "entry.h"
#include "AE_Effect.h"
#include "AE_EffectCB.h"
#include "AE_Macros.h"
#include "Param_Utils.h"
#include "AE_GeneralPlug.h"
#include "String_Utils.h"
#include "FadeUpMath.h"

enum TextMotionParam { TM_INPUT = 0, TM_PROGRESS, TM_DISTANCE, TM_OPACITY, TM_DURATION, TM_DELAY, TM_EASING, TM_DIRECTION, TM_NUM_PARAMS };
enum TextMotionParamIds { TM_PROGRESS_ID = 1, TM_DISTANCE_ID, TM_OPACITY_ID, TM_DURATION_ID, TM_DELAY_ID, TM_EASING_ID, TM_DIRECTION_ID };

extern "C" DllExport PF_Err EffectMain(PF_Cmd, PF_InData*, PF_OutData*, PF_ParamDef*[], PF_LayerDef*, void*);
