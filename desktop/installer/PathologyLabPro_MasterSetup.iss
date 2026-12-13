; Inno Setup Script for Pathology Lab Pro Master Setup
; Compiles dist\PathologyLabPro.exe, dist\SecretKeyGenerator.exe, and pathology_lab.db into a Windows Master Installer

#define MyAppName "Pathology Lab Pro"
#define MyAppVersion "6.0"
#define MyAppPublisher "Pathology Lab Pro Clinical Suite"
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
Name: "keydesktopicon"; Description: "Create Desktop shortcut for Secret Key Generator"; GroupDescription: "{cm:AdditionalIcons}"; Flags: unchecked

[Files]
Source: "..\dist\PathologyLabPro.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\SecretKeyGenerator.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\pathology_lab.db"; DestDir: "{app}"; Flags: onlyifdoesntexist uninsneveruninstall

[Icons]
Name: "{group}\Pathology Lab Pro"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\{#MyAppExeName}"
Name: "{group}\Secret Key Generator"; Filename: "{app}\{#MyKeyExeName}"; IconFilename: "{app}\{#MyKeyExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Pathology Lab Pro"; Filename: "{app}\{#MyAppExeName}"; IconFilename: "{app}\{#MyAppExeName}"; Tasks: desktopicon
Name: "{autodesktop}\Secret Key Generator"; Filename: "{app}\{#MyKeyExeName}"; IconFilename: "{app}\{#MyKeyExeName}"; Tasks: keydesktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent
