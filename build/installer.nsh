; Instalator w stylu nakładki (0.7.0): jedno ciemne okno 600 × 360 bez systemowego paska
; tytułu — grafika po lewej, po prawej strona powitalna z „Zainstaluj”, potem złoty pasek
; postępu; po instalacji overlay uruchamia się sam (kreator połączenia jest w aplikacji).
; Grafiki: scripts/installer-art → build/installer/*.bmp. Deinstalator zostaje standardowy,
; z ciemnymi ekranami (kolory niżej).
;
; Instalator nie jest „DPI aware”, więc Windows skaluje całe okno — współrzędne w pikselach.

!define MUI_BGCOLOR "0B0B0B"
!define MUI_TEXTCOLOR "E6E6E6"

!ifndef BUILD_UNINSTALLER
  !include nsDialogs.nsh
  !include LogicLib.nsh
  !include WinMessages.nsh

  !define PE_W 600
  !define PE_H 360
  !define PE_ART_W 220
  !define PE_BG 0B0B0B

  ; Bez strony końcowej okno zamyka się samo po instalacji.
  AutoCloseWindow true
  !define MUI_CUSTOMFUNCTION_GUIINIT peGuiInit

  Var peImgWelcome
  Var peImgClose
  Var peImgButton
  Var peImgNote

  ; Chowa standardowe elementy okna NSIS: przyciski, napis marki, linie i nagłówek.
  ; Przyciski działają dalej — klik w obrazek wysyła do okna WM_COMMAND jak one.
  !macro peHide ID
    GetDlgItem $R9 $HWNDPARENT ${ID}
    ShowWindow $R9 ${SW_HIDE}
  !macroend

  Function peChrome
    !insertmacro peHide 1
    !insertmacro peHide 2
    !insertmacro peHide 3
    !insertmacro peHide 1028
    !insertmacro peHide 1256
    !insertmacro peHide 1034
    !insertmacro peHide 1035
    !insertmacro peHide 1036
    !insertmacro peHide 1037
    !insertmacro peHide 1038
    !insertmacro peHide 1039
    !insertmacro peHide 1045
  FunctionEnd

  Function peGuiInit
    InitPluginsDir
    File "/oname=$PLUGINSDIR\pe-art.bmp" "${BUILD_RESOURCES_DIR}\installer\art.bmp"
    File "/oname=$PLUGINSDIR\pe-welcome.bmp" "${BUILD_RESOURCES_DIR}\installer\welcome.bmp"
    File "/oname=$PLUGINSDIR\pe-close.bmp" "${BUILD_RESOURCES_DIR}\installer\close.bmp"
    File "/oname=$PLUGINSDIR\pe-button.bmp" "${BUILD_RESOURCES_DIR}\installer\button.bmp"
    File "/oname=$PLUGINSDIR\pe-note.bmp" "${BUILD_RESOURCES_DIR}\installer\note.bmp"
    File "/oname=$PLUGINSDIR\pe-progress.bmp" "${BUILD_RESOURCES_DIR}\installer\progress.bmp"

    ; Bez paska tytułu i ramki: WS_CAPTION | WS_SYSMENU | WS_THICKFRAME | WS_MINIMIZEBOX | WS_MAXIMIZEBOX.
    System::Call "user32::GetWindowLong(p $HWNDPARENT, i -16) i .r0"
    IntOp $0 $0 & 0xFF30FFFF
    System::Call "user32::SetWindowLong(p $HWNDPARENT, i -16, i r0)"

    ; Wyśrodkowane okno 600 × 360.
    System::Call "user32::GetSystemMetrics(i 0) i .r1"
    System::Call "user32::GetSystemMetrics(i 1) i .r2"
    IntOp $1 $1 - ${PE_W}
    IntOp $1 $1 / 2
    IntOp $2 $2 - ${PE_H}
    IntOp $2 $2 / 2
    System::Call "user32::SetWindowPos(p $HWNDPARENT, p 0, i r1, i r2, i ${PE_W}, i ${PE_H}, i 0x24)"

    ; Windows 11: zaokrąglone rogi i złota ramka; na starszych wywołania po prostu nie działają.
    System::Call "dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 33, *i 2, i 4)"
    System::Call "dwmapi::DwmSetWindowAttribute(p $HWNDPARENT, i 34, *i 0x0027A2C9, i 4)"

    ; Strony (miejsce 1018) zajmują prawą część okna, grafika — lewą.
    GetDlgItem $0 $HWNDPARENT 1018
    System::Call "user32::SetWindowPos(p r0, p 0, i ${PE_ART_W}, i 0, i 380, i ${PE_H}, i 0x14)"
    System::Call "user32::CreateWindowEx(i 0, w 'STATIC', w '', i 0x5000000E, i 0, i 0, i ${PE_ART_W}, i ${PE_H}, p $HWNDPARENT, p 0, p 0, p 0) p .r1"
    System::Call "user32::LoadImage(p 0, w '$PLUGINSDIR\pe-art.bmp', i 0, i 0, i 0, i 0x10) p .r2"
    SendMessage $1 0x0172 0 $2

    Call peChrome
  FunctionEnd

  Function peNextClick
    Pop $0
    SendMessage $HWNDPARENT ${WM_COMMAND} 1 0
  FunctionEnd

  Function peCancelClick
    Pop $0
    SendMessage $HWNDPARENT ${WM_COMMAND} 2 0
  FunctionEnd

  Function peWelcomeCreate
    Call peChrome
    nsDialogs::Create 1018
    Pop $0
    ${If} $0 == error
      Abort
    ${EndIf}
    SetCtlColors $0 "" ${PE_BG}
    System::Call "user32::SetWindowPos(p r0, p 0, i ${PE_ART_W}, i 0, i 380, i ${PE_H}, i 0x14)"

    ${NSD_CreateBitmap} 0 0 344 225 ""
    Pop $1
    ${NSD_SetImage} $1 "$PLUGINSDIR\pe-welcome.bmp" $peImgWelcome

    ${NSD_CreateBitmap} 344 0 36 36 ""
    Pop $1
    ${NSD_AddStyle} $1 ${SS_NOTIFY}
    ${NSD_SetImage} $1 "$PLUGINSDIR\pe-close.bmp" $peImgClose
    ${NSD_OnClick} $1 peCancelClick

    ${NSD_CreateBitmap} 80 240 220 48 ""
    Pop $1
    ${NSD_AddStyle} $1 ${SS_NOTIFY}
    ${NSD_SetImage} $1 "$PLUGINSDIR\pe-button.bmp" $peImgButton
    ${NSD_OnClick} $1 peNextClick

    ${NSD_CreateBitmap} 0 300 380 56 ""
    Pop $1
    ${NSD_SetImage} $1 "$PLUGINSDIR\pe-note.bmp" $peImgNote

    nsDialogs::Show
    ${NSD_FreeImage} $peImgWelcome
    ${NSD_FreeImage} $peImgClose
    ${NSD_FreeImage} $peImgButton
    ${NSD_FreeImage} $peImgNote
  FunctionEnd

  ; Strona instalacji: zamiast listy szczegółów — tytuł i złoty pasek postępu.
  Function peInstShow
    Call peChrome
    FindWindow $0 "#32770" "" $HWNDPARENT
    SetCtlColors $0 "" ${PE_BG}
    System::Call "user32::SetWindowPos(p r0, p 0, i ${PE_ART_W}, i 0, i 380, i ${PE_H}, i 0x14)"
    GetDlgItem $1 $0 1016
    ShowWindow $1 ${SW_HIDE}
    GetDlgItem $1 $0 1027
    ShowWindow $1 ${SW_HIDE}
    GetDlgItem $1 $0 1006
    ShowWindow $1 ${SW_HIDE}

    GetDlgItem $1 $0 1004
    System::Call "uxtheme::SetWindowTheme(p r1, w '', w '')"
    SendMessage $1 0x0409 0 0x0027A2C9
    SendMessage $1 0x2001 0 0x00242424
    System::Call "user32::SetWindowPos(p r1, p 0, i 40, i 196, i 300, i 8, i 0x14)"

    System::Call "user32::CreateWindowEx(i 0, w 'STATIC', w '', i 0x5000000E, i 0, i 0, i 380, i 180, p r0, p 0, p 0, p 0) p .r2"
    System::Call "user32::LoadImage(p 0, w '$PLUGINSDIR\pe-progress.bmp', i 0, i 0, i 0, i 0x10) p .r3"
    SendMessage $2 0x0172 0 $3
  FunctionEnd
!endif

!macro customWelcomePage
  Page custom peWelcomeCreate
!macroend

; Wstawiane tuż przed stroną instalacji — tu podpinamy jej wygląd.
!macro customPageAfterChangeDir
  !define MUI_PAGE_CUSTOMFUNCTION_SHOW peInstShow
!macroend

; Bez strony końcowej — overlay uruchamia się sam (customInstall).
!macro customFinishPage
!macroend

; Zawsze dla bieżącego użytkownika, bez pytania o tryb instalacji.
!macro customInstallMode
  StrCpy $isForceCurrentInstall "1"
!macroend

!macro customInstall
  ${IfNot} ${Silent}
    HideWindow
    ${StdUtils.ExecShellAsUser} $0 "$launchLink" "open" ""
  ${EndIf}
!macroend
