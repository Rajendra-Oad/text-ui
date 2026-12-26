$ErrorActionPreference = 'Stop'

$workspace = Split-Path -Parent $PSScriptRoot
$sdkRoot = if ($env:TEXTMOTION_AE_SDK_ROOT) { $env:TEXTMOTION_AE_SDK_ROOT } else { 'D:\AdobeSDK\AfterEffects-2023\AfterEffectsSDK' }
$vsDevCmd = 'C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\Common7\Tools\VsDevCmd.bat'
$cmake = 'C:\Program Files\CMake\bin\cmake.exe'
$ninja = 'C:\Program Files (x86)\Microsoft Visual Studio\2022\BuildTools\Common7\IDE\CommonExtensions\Microsoft\CMake\Ninja\ninja.exe'
$buildDir = Join-Path $workspace 'build\native'

foreach ($path in @($sdkRoot, $vsDevCmd, $cmake, $ninja)) {
    if (-not (Test-Path -LiteralPath $path)) { throw "Required build dependency not found: $path" }
}

$configure = "call `"$vsDevCmd`" -arch=x64 -host_arch=x64 && `"$cmake`" -S `"$workspace`" -B `"$buildDir`" -G Ninja -DCMAKE_MAKE_PROGRAM=`"$ninja`" -DCMAKE_BUILD_TYPE=Release -DAE_SDK_ROOT=`"$sdkRoot`""
cmd.exe /d /s /c $configure
if ($LASTEXITCODE -ne 0) { throw "CMake configure failed with exit code $LASTEXITCODE" }

$build = "call `"$vsDevCmd`" -arch=x64 -host_arch=x64 && `"$cmake`" --build `"$buildDir`" --parallel 2"
cmd.exe /d /s /c $build
if ($LASTEXITCODE -ne 0) { throw "Native build failed with exit code $LASTEXITCODE" }

$test = "call `"$vsDevCmd`" -arch=x64 -host_arch=x64 && `"$cmake`" --build `"$buildDir`" --target test"
cmd.exe /d /s /c $test
if ($LASTEXITCODE -ne 0) { throw "Native tests failed with exit code $LASTEXITCODE" }

$plugin = Join-Path $workspace 'dist\native\TextMotionNative.aex'
if (-not (Test-Path -LiteralPath $plugin)) { throw "Expected plugin was not generated: $plugin" }
Get-Item -LiteralPath $plugin | Select-Object FullName, Length, LastWriteTime
Get-FileHash -LiteralPath $plugin -Algorithm SHA256
