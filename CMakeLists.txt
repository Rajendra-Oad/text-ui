cmake_minimum_required(VERSION 3.21)

project(TextMotionNative VERSION 0.2.0 LANGUAGES CXX)

set(CMAKE_CXX_STANDARD 17)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)

set(AE_SDK_ROOT "" CACHE PATH "After Effects SDK root, e.g. D:/AdobeSDK/AfterEffects-2023/AfterEffectsSDK")
set(TEXTMOTION_OUTPUT_DIR "${CMAKE_SOURCE_DIR}/dist/native")

if(NOT AE_SDK_ROOT)
  message(FATAL_ERROR "AE_SDK_ROOT is required. This project builds against the verified Adobe SDK.")
endif()

set(AE_EXAMPLES "${AE_SDK_ROOT}/Examples")
set(AE_HEADERS "${AE_EXAMPLES}/Headers")
set(AE_UTIL "${AE_EXAMPLES}/Util")
set(AE_RESOURCES "${AE_EXAMPLES}/Resources")
set(PIPL_TOOL "${AE_RESOURCES}/PiPLtool.exe")

foreach(required_path IN ITEMS "${AE_HEADERS}/AE_Effect.h" "${AE_UTIL}/Param_Utils.h" "${PIPL_TOOL}")
  if(NOT EXISTS "${required_path}")
    message(FATAL_ERROR "Required Adobe SDK file not found: ${required_path}")
  endif()
endforeach()

set(GENERATED_DIR "${CMAKE_BINARY_DIR}/generated")
file(MAKE_DIRECTORY "${GENERATED_DIR}")
set(PIPL_RC "${GENERATED_DIR}/TextMotionNativePiPL.rc")
set(PIPL_RR "${GENERATED_DIR}/TextMotionNativePiPL.rr")
set(PIPL_RRC "${GENERATED_DIR}/TextMotionNativePiPL.rrc")

add_custom_command(
  OUTPUT "${PIPL_RC}"
  COMMAND "${CMAKE_CXX_COMPILER}" /nologo "/I${AE_HEADERS}" /EP
          "${CMAKE_CURRENT_SOURCE_DIR}/native/TextMotionNativePiPL.r"
          > "${PIPL_RR}"
  COMMAND "${PIPL_TOOL}" "${PIPL_RR}" "${PIPL_RRC}"
  COMMAND "${CMAKE_CXX_COMPILER}" /nologo /D MSWindows /EP "${PIPL_RRC}" > "${PIPL_RC}"
  DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/native/TextMotionNativePiPL.r" "${PIPL_TOOL}"
  VERBATIM
)

add_library(TextMotionNative MODULE
  native/TextMotionNative.cpp
  native/TextMotionNative.rc
  native/FadeUpMath.h
  "${PIPL_RC}"
)
target_include_directories(TextMotionNative PRIVATE "${AE_HEADERS}" "${AE_HEADERS}/SP" "${AE_HEADERS}/Win" "${AE_RESOURCES}" "${AE_UTIL}")
target_compile_definitions(TextMotionNative PRIVATE MSWindows WIN32 _WINDOWS _CRT_SECURE_NO_WARNINGS NOMINMAX)
set_target_properties(TextMotionNative PROPERTIES
  PREFIX ""
  SUFFIX ".aex"
  OUTPUT_NAME "TextMotionNative"
  RUNTIME_OUTPUT_DIRECTORY "${TEXTMOTION_OUTPUT_DIR}"
  LIBRARY_OUTPUT_DIRECTORY "${TEXTMOTION_OUTPUT_DIR}"
  ARCHIVE_OUTPUT_DIRECTORY "${CMAKE_BINARY_DIR}/lib"
)

enable_testing()
add_executable(TextMotionNativeMathTests tests/FadeUpMathTests.cpp)
target_include_directories(TextMotionNativeMathTests PRIVATE native)
add_test(NAME TextMotionNativeMathTests COMMAND TextMotionNativeMathTests)

