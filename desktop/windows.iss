#ifdef CI
  #define Product "CRTicket CI"
  #define Package "CRTicket-CI"
#else
  #define Product "CRTicket"
  #define Package "CRTicket"
#endif

[Setup]
#ifdef CI
AppId=cc.samlab.ticket.ci
#else
AppId=cc.samlab.ticket
#endif
AppName={#Product}
AppVerName={#Product}
UninstallDisplayName={#Product}
AppVersion={#AppVersion}
AppPublisher=Sam-Lab
DefaultDirName={localappdata}\Programs\{#Product}
PrivilegesRequired=lowest
#if Arch == "x64"
ArchitecturesAllowed=x64compatible
#else
ArchitecturesAllowed=arm64
#endif
SetupIconFile=dist\CRTicket.ico
UninstallDisplayIcon={app}\{#Product}.exe
OutputDir=..\desktop-out
OutputBaseFilename={#Package}-Windows-{#Arch}-Setup
WizardStyle=modern
Compression=lzma2/fast
SolidCompression=yes
DefaultGroupName={#Product}
DisableProgramGroupPage=yes
DisableDirPage=no

[Files]
Source: "..\desktop-out\{#Product}-win32-{#Arch}\*"; DestDir: "{app}"; Flags: ignoreversion recursesubdirs createallsubdirs

[Tasks]
Name: "desktopicon"; Description: "创建桌面快捷方式"; Flags: unchecked

[Icons]
Name: "{group}\{#Product}"; Filename: "{app}\{#Product}.exe"
Name: "{userdesktop}\{#Product}"; Filename: "{app}\{#Product}.exe"; Tasks: desktopicon

[Run]
Filename: "{app}\{#Product}.exe"; Description: "启动 {#Product}"; Flags: nowait postinstall skipifsilent

[Code]
const
  TileRoot = 'Software\Microsoft\Windows\CurrentVersion\Start\TileProperties';
  UtilitiesCategory = 9;

procedure CurStepChanged(CurStep: TSetupStep);
var
  TileKey: String;
  Category: Cardinal;
begin
  if CurStep <> ssPostInstall then Exit;
  // 部分 Windows 11 版本按快捷方式目标路径缓存分类。仅尝试设置未分类的应用。
  if not RegKeyExists(HKCU, TileRoot) then Exit;
  TileKey := TileRoot + '\W~' + ExpandConstant('{app}\{#Product}.exe');
  if RegValueExists(HKCU, TileKey, 'Category') then
  begin
    if not RegQueryDWordValue(HKCU, TileKey, 'Category', Category) then Exit;
    if Category <> 0 then Exit;
  end;
  RegWriteDWordValue(HKCU, TileKey, 'Category', UtilitiesCategory);
end;

[Messages]
SetupAppTitle=安装程序
SetupWindowTitle=安装 %1
ButtonBack=上一步(&B)
ButtonNext=下一步(&N)
ButtonInstall=安装(&I)
ButtonCancel=取消
ButtonFinish=完成(&F)
ButtonWizardBrowse=浏览(&R)...
ButtonYes=是(&Y)
ButtonNo=否(&N)
ButtonOK=确定
WizardSelectDir=选择安装位置
SelectDirDesc=将 [name] 安装到哪里？
SelectDirLabel3=[name] 将安装到以下文件夹。
SelectDirBrowseLabel=点击“浏览”选择其他文件夹，或点击“下一步”继续。
DiskSpaceMBLabel=至少需要 [mb] MB 可用磁盘空间。
WizardSelectTasks=快捷方式
SelectTasksDesc=选择安装选项
SelectTasksLabel2=选择需要的快捷方式，然后点击“下一步”。
WizardReady=准备安装
ReadyLabel1=已准备好安装 [name]。
ReadyLabel2a=点击“安装”继续，或点击“上一步”修改设置。
ReadyMemoDir=安装位置
ReadyMemoTasks=安装选项
WizardInstalling=正在安装
InstallingLabel=正在安装 [name]，请稍候。
StatusExtractFiles=正在解压文件...
FinishedHeadingLabel=[name] 安装完成
FinishedLabel=已在此电脑上安装 [name]。
ClickFinish=点击“完成”退出安装程序。
ConfirmUninstall=确定要卸载 %1 吗？
UninstalledAll=已卸载 %1。
