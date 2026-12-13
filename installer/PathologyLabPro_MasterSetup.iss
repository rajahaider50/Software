; Inno Setup Script for Pathology Lab Pro Master Setup
; Compiles dist\PathologyLabPro.exe, dist\SecretKeyGenerator.exe, and pathology_lab.db into a Windows Master Installer

#define MyAppName "Pathology Lab Pro Master"
#define MyAppVersion "5.0"
#define MyAppPublisher "Pathology Lab Pro"
#define MyAppExeName "PathologyLabPro.exe"
#define MyKeyExeName "SecretKeyGenerator.exe"

[Setup]
AppId={{8D6B4A31-5E29-4C7A-9E3E-71B2A55F9012}
AppName={#MyAppName}
AppVersion={#MyAppVersion}
AppPublisher={#MyAppPublisher}
DefaultDirName={autopf}\PathologyLabPro
DefaultGroupName={#MyAppName}
AllowNoIcons=yes
OutputDir=..\dist
OutputBaseFilename=PathologyLabPro_MasterSetup
Compression=lzma
SolidCompression=yes
WizardStyle=modern
PrivilegesRequired=lowest

[Languages]
Name: "english"; MessagesFile: "compiler:Default.isl"

[Tasks]
Name: "desktopicon"; Description: "{cm:CreateDesktopIcon}"; GroupDescription: "{cm:AdditionalIcons}"

[Files]
Source: "..\dist\PathologyLabPro.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\SecretKeyGenerator.exe"; DestDir: "{app}"; Flags: ignoreversion
Source: "..\dist\pathology_lab.db"; DestDir: "{app}"; Flags: onlyifdoesntexist uninsneveruninstall

[Icons]
Name: "{group}\Pathology Lab Pro"; Filename: "{app}\{#MyAppExeName}"
Name: "{group}\Secret Key Generator"; Filename: "{app}\{#MyKeyExeName}"
Name: "{group}\{cm:UninstallProgram,{#MyAppName}}"; Filename: "{uninstallexe}"
Name: "{autodesktop}\Pathology Lab Pro"; Filename: "{app}\{#MyAppExeName}"; Tasks: desktopicon

[Run]
Filename: "{app}\{#MyAppExeName}"; Description: "{cm:LaunchProgram,{#StringChange(MyAppName, '&', '&&')}}"; Flags: nowait postinstall skipifsilent
