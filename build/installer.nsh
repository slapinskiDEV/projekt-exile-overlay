; Wygląd instalatora w stylu nakładki: ciemne tło i jasny tekst na ekranach powitania,
; końca i w nagłówku (wnętrze stron zostaje systemowe — NSIS nie maluje całych okien).
; Grafiki: scripts/installer-art (installerSidebar.bmp, installerHeader.bmp).
!define MUI_BGCOLOR "0B0B0B"
!define MUI_TEXTCOLOR "E6E6E6"

!macro customWelcomePage
  !define MUI_WELCOMEPAGE_TITLE "Projekt Exile Overlay"
  !define MUI_WELCOMEPAGE_TEXT "Kontrakty i pomoc graczy prosto w Path of Exile 2 — bez wychodzenia z gry.$\r$\n$\r$\nInstalacja zajmie chwilę. Po niej overlay przeprowadzi Cię przez połączenie z kontem na projektexile.pl.$\r$\n$\r$\nKliknij „Dalej”, aby kontynuować."
  !insertmacro MUI_PAGE_WELCOME
!macroend
