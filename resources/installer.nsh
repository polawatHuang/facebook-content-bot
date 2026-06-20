; Custom NSIS script — force-kill the running app before install/uninstall
; This prevents the "cannot be closed, please close manually" dialog

!macro preInit
  ; Kill any running instance before installation begins
  nsExec::ExecToStack 'taskkill /F /IM "Facebook Content Planner.exe" /T'
  Pop $0
  Pop $1
  Sleep 1000
!macroend

!macro customUnInit
  ; Kill any running instance before uninstallation begins
  nsExec::ExecToStack 'taskkill /F /IM "Facebook Content Planner.exe" /T'
  Pop $0
  Pop $1
  Sleep 1000
!macroend
