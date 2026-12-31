; Glyphbeat per-user installer (Release Candidate / Release).
; This is a CEP panel package, not an AEX/PRM effect installer.
; Does NOT bundle third-party proprietary plugins, alter unrelated Adobe extensions, or force PlayerDebugMode unless opted in.

#define ProductName "Glyphbeat"
#define ProductVersion "1.0.6"
#define NumericVersion "1.0.6.0"
#define ExtensionId "com.rajendraoad.textui"
#define SourceRoot "..\extension"

[Setup]
AppId={{8B9E4C38-2E37-4D6D-9B5E-5C54E7BCE1D7}
AppName={#ProductName}
AppVersion={#ProductVersion}
AppVerName={#ProductName} v{#ProductVersion}
VersionInfoVersion={#NumericVersion}
AppPublisher=Glyphbeat
DefaultDirName={userappdata}\Adobe\CEP\extensions\{#ExtensionId}
DisableDirPage=no
DisableProgramGroupPage=yes
PrivilegesRequired=lowest
SetupLogging=yes
CloseApplications=yes
OutputDir=output
OutputBaseFilename=TextMotionNative-Setup-v{#ProductVersion}
Compression=lzma2
SolidCompression=yes
WizardStyle=modern
Uninstallable=yes
UninstallDisplayName={#ProductName} CEP panel

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "devmode"; Description: "Enable CEP developer mode (PlayerDebugMode) and install .debug"; Flags: unchecked

[Files]
Source: "{#SourceRoot}\index.html"; DestDir: "{app}"; Flags: ignoreversion
Source: "{#SourceRoot}\CSXS\manifest.xml"; DestDir: "{app}\CSXS"; Flags: ignoreversion
Source: "{#SourceRoot}\css\studio.css"; DestDir: "{app}\css"; Flags: ignoreversion
Source: "{#SourceRoot}\js\panel.js"; DestDir: "{app}\js"; Flags: ignoreversion
Source: "{#SourceRoot}\js\presets.js"; DestDir: "{app}\js"; Flags: ignoreversion
Source: "{#SourceRoot}\js\fonts-data.js"; DestDir: "{app}\js"; Flags: ignoreversion
Source: "{#SourceRoot}\js\inventory-data.js"; DestDir: "{app}\js"; Flags: ignoreversion
Source: "{#SourceRoot}\js\core\*"; DestDir: "{app}\js\core"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#SourceRoot}\js\services\*"; DestDir: "{app}\js\services"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#SourceRoot}\js\ui\*"; DestDir: "{app}\js\ui"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#SourceRoot}\js\presets.user.js"; DestDir: "{app}\js"; Flags: onlyifdoesntexist uninsneveruninstall
Source: "{#SourceRoot}\host\*"; DestDir: "{app}\host"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#SourceRoot}\jsx\*"; DestDir: "{app}\jsx"; Flags: recursesubdirs createallsubdirs ignoreversion
Source: "{#SourceRoot}\lib\CSInterface.js"; DestDir: "{app}\lib"; Flags: ignoreversion
Source: "{#SourceRoot}\.debug"; DestDir: "{app}"; Flags: onlyifdoesntexist uninsneveruninstall skipifsourcedoesntexist; Tasks: devmode
Source: "GUIDE.txt"; DestDir: "{app}"; Flags: ignoreversion uninsneveruninstall

[Dirs]
Name: "{userdocs}\TextMotion"; Flags: uninsneveruninstall
Name: "{userdocs}\TextMotion\Templates"; Flags: uninsneveruninstall
Name: "{userdocs}\TextMotion\SFX"; Flags: uninsneveruninstall

[Registry]
Root: HKCU; Subkey: "Software\Adobe\CSXS.10"; ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"; Flags: uninsdeletekeyifempty; Tasks: devmode
Root: HKCU; Subkey: "Software\Adobe\CSXS.11"; ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"; Flags: uninsdeletekeyifempty; Tasks: devmode
Root: HKCU; Subkey: "Software\Adobe\CSXS.12"; ValueType: string; ValueName: "PlayerDebugMode"; ValueData: "1"; Flags: uninsdeletekeyifempty; Tasks: devmode

[Icons]
Name: "{group}\{#ProductName} extension folder"; Filename: "{app}"
Name: "{group}\Edit saved presets"; Filename: "{sys}\notepad.exe"; Parameters: """{app}\js\presets.user.js"""

[UninstallDelete]
Type: dirifempty; Name: "{app}\CSXS"
Type: dirifempty; Name: "{app}\css"
Type: dirifempty; Name: "{app}\js\core"
Type: dirifempty; Name: "{app}\js\services"
Type: dirifempty; Name: "{app}\js\ui"
Type: dirifempty; Name: "{app}\js"
Type: dirifempty; Name: "{app}\host\ppro"
Type: dirifempty; Name: "{app}\host\ae"
Type: dirifempty; Name: "{app}\host"
Type: dirifempty; Name: "{app}\jsx"
Type: dirifempty; Name: "{app}\lib"
Type: dirifempty; Name: "{app}"

[Code]
procedure CurStepChanged(CurStep: TSetupStep);
var
  AppDir, BackupRoot, Stamp, BackupDir: String;
begin
  if CurStep = ssInstall then
  begin
    AppDir := ExpandConstant('{app}');
    if DirExists(AppDir) then
    begin
      BackupRoot := ExpandConstant('{localappdata}\TextMotionNative\cep-backups');
      ForceDirectories(BackupRoot);
      Stamp := GetDateTimeString('yyyymmdd-hhnnss', '-', ':');
      BackupDir := BackupRoot + '\installer-backup-' + Stamp;
      ForceDirectories(BackupDir);
      if FileExists(AppDir + '\CSXS\manifest.xml') then
        FileCopy(AppDir + '\CSXS\manifest.xml', BackupDir + '\manifest.xml', False);
      if FileExists(AppDir + '\js\presets.user.js') then
        FileCopy(AppDir + '\js\presets.user.js', BackupDir + '\presets.user.js', False);
    end;
  end;
end;
