; Inno Setup 6 Script for Homigo Care — Diagnostic Lab Suite (Unified Master Setup v8.0)
; Compiles native standalone Windows executables + starter database into PathologyLabPro_MasterSetup.exe

#define MyAppName "Homigo Care Lab Suite"
#define MyAppVersion "8.0.0"
#define MyAppShortVer "v8.0"
#define MyAppPublisher "Homigo Care Diagnostic Lab Suite"
#define MyAppExeName "PathologyLabPro.exe"
#define MyKeyExeName "SecretKeyGenerator.exe"

[Setup]
AppId={{8D6B4A31-5E29-4C7A-9E3E-71B2A55F9012}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppVerName={#MyAppName} {#MyAppShortVer}
AppPublisher={#MyAppPublisher}
AppComments=Homigo Care Diagnostic Lab Suite — Because Care Begins at Home
VersionInfoVersion=8.0.0.0
VersionInfoProductName={#MyAppName}
VersionInfoProductVersion=8.0.0.0
DefaultDirName={localappdata}\HomigoCareLabSuite
DefaultGroupName={#MyAppName}
DisableWelcomePage=no
DisableDirPage=no
DisableProgramGroupPage=no
DisableReadyPage=no
DisableFinishedPage=no
DirExistsWarning=auto
AllowNoIcons=yes
AppMutex=HomigoCareLabSuiteMutex
CloseApplications=yes
RestartApplications=no
OutputDir=..\dist
OutputBaseFilename=PathologyLabPro_MasterSetup
SetupIconFile=..\assets\icons\app_icon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
UninstallDisplayName={#MyAppName} {#MyAppShortVer}
WizardImageFile=wizard_sidebar.bmp
WizardSmallImageFile=wizard_small.bmp
WizardImageStretch=no
InfoBeforeFile=ReleaseNotes_v8.txt
Compression=lzma2/ultra64
SolidCompression=yes
WizardStyle=modern
WizardResizable=yes
PrivilegesRequired=lowest
PrivilegesRequiredOverridesAllowed=dialog

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Types]
Name: "full"; Description: "Full Installation (Diagnostic Suite + Owner Key Manager)"
Name: "compact"; Description: "Clinical Terminal Only (Diagnostic Suite)"
Name: "custom"; Description: "Custom Installation"; Flags: iscustom

[Components]
Name: "main"; Description: "Homigo Care Diagnostic Lab Suite v8.0 (Core Clinical App & A4/80mm PDF Engine)"; Types: full compact custom; Flags: fixed
Name: "keygen"; Description: "Homigo Care Secret Key Manager v8.0 (Owner License Key Generator)"; Types: full custom

[Tasks]
Name: "desktopicon"; Description: "Create a Desktop icon for Homigo Care Lab Suite"; GroupDescription: "{cm:AdditionalIcons}"; Components: main
Name: "keydesktopicon"; Description: "Create a Desktop icon for Homigo Care Key Manager"; GroupDescription: "{cm:AdditionalIcons}"; Components: keygen; Flags: unchecked

[Files]
Source: "..\dist\{#MyAppExeName}"; DestDir: "{app}"; Components: main; Flags: ignoreversion
Source: "..\dist\{#MyKeyExeName}"; DestDir: "{app}"; Components: keygen; Flags: ignoreversion
Source: "..\dist\pathology_lab.db"; DestDir: "{app}"; Components: main; Flags: onlyifdoesntexist uninsneveruninstall
Source: "ReleaseNotes_v8.txt"; DestDir: "{app}"; Components: main; Flags: ignoreversion
#ifexist "MicrosoftEdgeWebview2Setup.exe"
Source: "MicrosoftEdgeWebview2Setup.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall
#endif

[Icons]
Name: "{group}\Homigo Care Lab Suite"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\{#MyAppExeName}"; Components: main
Name: "{group}\Homigo Care Key Manager"; Filename: "{app}\{#MyKeyExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\{#MyKeyExeName}"; Components: keygen
Name: "{group}\Release Notes (v8.0)"; Filename: "{app}\ReleaseNotes_v8.txt"; Components: main
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Homigo Care Lab Suite"; Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\{#MyAppExeName}"; Components: main; Tasks: desktopicon
Name: "{autodesktop}\Homigo Care Key Manager"; Filename: "{app}\{#MyKeyExeName}"; WorkingDir: "{app}"; IconFilename: "{app}\{#MyKeyExeName}"; Components: keygen; Tasks: keydesktopicon

[Run]
#ifexist "MicrosoftEdgeWebview2Setup.exe"
Filename: "{tmp}\MicrosoftEdgeWebview2Setup.exe"; Parameters: "/silent /install"; Check: NeedsWebView2; StatusMsg: "Installing Microsoft Edge WebView2 Runtime..."; Flags: waituntilterminated
#endif
Filename: "{app}\{#MyAppExeName}"; WorkingDir: "{app}"; Description: "Launch Homigo Care Diagnostic Lab Suite v8.0"; Components: main; Flags: nowait postinstall skipifsilent

[Code]
function NeedsWebView2(): Boolean;
var
  Ver: String;
begin
  Result := True;
  if RegQueryStringValue(HKEY_LOCAL_MACHINE, 'SOFTWARE\WOW6432Node\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver) and (Ver <> '') then
    Result := False
  else if RegQueryStringValue(HKEY_CURRENT_USER, 'Software\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver) and (Ver <> '') then
    Result := False
  else if RegQueryStringValue(HKEY_LOCAL_MACHINE, 'SOFTWARE\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}', 'pv', Ver) and (Ver <> '') then
    Result := False;
end;
