; Installer für den Fußballrechner (ohne Adminrechte, für den angemeldeten Nutzer)
Unicode true
!include "MUI2.nsh"

!define APP "Fußballrechner"
!define EXE "Fussballrechner.exe"
!define VERSION "1.2.0"
!define UNKEY "Software\Microsoft\Windows\CurrentVersion\Uninstall\Fussballrechner"

Name "${APP}"
OutFile "dist\Fussballrechner-Setup-${VERSION}.exe"
InstallDir "$LOCALAPPDATA\Programs\Fussballrechner"
RequestExecutionLevel user
SetCompressor /SOLID lzma
BrandingText "${APP} ${VERSION}"

!define MUI_ICON "build\icon.ico"
!define MUI_UNICON "build\icon.ico"
!define MUI_ABORTWARNING
!define MUI_FINISHPAGE_RUN "$INSTDIR\${EXE}"
!define MUI_FINISHPAGE_RUN_TEXT "${APP} jetzt starten"
!insertmacro MUI_PAGE_INSTFILES
!insertmacro MUI_PAGE_FINISH
!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES
!insertmacro MUI_LANGUAGE "German"

VIProductVersion "${VERSION}.0"
VIAddVersionKey /LANG=${LANG_GERMAN} "ProductName" "${APP}"
VIAddVersionKey /LANG=${LANG_GERMAN} "FileDescription" "${APP} – Installation"
VIAddVersionKey /LANG=${LANG_GERMAN} "FileVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_GERMAN} "ProductVersion" "${VERSION}"
VIAddVersionKey /LANG=${LANG_GERMAN} "CompanyName" "Mastfrosch"
VIAddVersionKey /LANG=${LANG_GERMAN} "LegalCopyright" ""

Section "Install"
  ; laufende App beenden, damit die Dateien ersetzt werden können
  nsExec::Exec 'taskkill /f /im ${EXE}'
  Sleep 500
  ; alte Programmdateien entfernen (Spielstände liegen woanders und bleiben)
  RMDir /r "$INSTDIR\resources"
  SetOutPath "$INSTDIR"
  File /r "dist\win-unpacked\*"
  WriteUninstaller "$INSTDIR\Deinstallieren.exe"
  CreateShortcut "$DESKTOP\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  CreateShortcut "$SMPROGRAMS\${APP}.lnk" "$INSTDIR\${EXE}" "" "$INSTDIR\${EXE}" 0
  WriteRegStr HKCU "${UNKEY}" "DisplayName" "${APP}"
  WriteRegStr HKCU "${UNKEY}" "DisplayVersion" "${VERSION}"
  WriteRegStr HKCU "${UNKEY}" "Publisher" "Mastfrosch"
  WriteRegStr HKCU "${UNKEY}" "DisplayIcon" "$INSTDIR\${EXE}"
  WriteRegStr HKCU "${UNKEY}" "InstallLocation" "$INSTDIR"
  WriteRegStr HKCU "${UNKEY}" "UninstallString" '"$INSTDIR\Deinstallieren.exe"'
  WriteRegDWORD HKCU "${UNKEY}" "NoModify" 1
  WriteRegDWORD HKCU "${UNKEY}" "NoRepair" 1
SectionEnd

; Beim Deinstallieren bleiben die Spielstände (AppData\Roaming\Fußballrechner) erhalten
Section "Uninstall"
  nsExec::Exec 'taskkill /f /im ${EXE}'
  Sleep 500
  Delete "$DESKTOP\${APP}.lnk"
  Delete "$SMPROGRAMS\${APP}.lnk"
  RMDir /r "$INSTDIR"
  DeleteRegKey HKCU "${UNKEY}"
SectionEnd
