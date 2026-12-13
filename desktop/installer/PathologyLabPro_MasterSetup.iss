; Inno Setup Script for Homigo Care — Diagnostic Lab Suite (Master Setup)
; Compiles dist\PathologyLabPro.exe, dist\SecretKeyGenerator.exe, and pathology_lab.db into a Windows Master Installer

#define MyAppName "Homigo Care Lab Suite"
#define MyAppVersion "7.0"
#define MyAppPublisher "Homigo Care Diagnostic Lab Suite"
#define MyAppExeName "PathologyLabPro.exe"
#define MyKeyExeName "SecretKeyGenerator.exe"

[Setup]
AppId={{8D6B4A31-5E29-4C7A-9E3E-71B2A55F9012}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={localappdata}\PathologyLabPro
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=..\dist
OutputBaseFilename=PathologyLabPro_MasterSetup
SetupIconFile=..\assets\icons\app_icon.ico
UninstallDisplayIcon={app}\{#MyAppExeName}
Compression=lzma
SolidCompression=yes
WizardStyle=modern
WizardResizable=yes
PrivilegesRequired=lowest

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"
Name: "keydesktopicon"; Description: "Create Desktop shortcut for Homigo Care Key Manager"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\dist\PathologyLabPro.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\SecretKeyGenerator.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\pathology_lab.db"; DestDir: "{app}"; Flags: onlyifdoesntexist uninsneveruninstall
#ifexist "MicrosoftEdgeWebview2Setup.exe"
Source: "MicrosoftEdgeWebview2Setup.exe"; DestDir: "{tmp}"; Flags: deleteafterinstall
#endif

[Icons]
Name: "{group}\Homigo Care Lab Suite"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\{#MyAppExeName}"
Name: "{group}\Homigo Care Key Manager"; Filename: "{app}\{#MyKeyExeName}"; IconFilename: "{app}\{#MyKeyExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Homigo Care Lab Suite"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\{#MyAppExeName}"; Tasks: desktopicon
Name: "{autodesktop}\Homigo Care Key Manager"; Filename: "{app}\{#MyKeyExeName}"; IconFilename: "{app}\{#MyKeyExeName}"; Tasks: keydesktopicon

[Run]
#ifexist "MicrosoftEdgeWebview2Setup.exe"
Filename: "{tmp}\MicrosoftEdgeWebview2Setup.exe"; Parameters: "/silent /install"; Check: NeedsWebView2; StatusMsg: "Installing Microsoft Edge WebView2 Runtime..."; Flags: waituntilterminated
#endif
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent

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
