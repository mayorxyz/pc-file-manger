# DiskPilot Windows Verification Checklist

Run this checklist on Windows 10/11 (x64) after installing the NSIS build or launching the portable `.exe` from GitHub Actions (`DiskPilot-windows-x64`) or `npm run dist:win`.

Also run the automated smoke test:

```powershell
npm run smoke
```

This writes `smoke-report.json` in the working directory with pass/fail results for every main IPC handler.

## Page, Widget & Setting Verification Table

| Page | Feature | How to test | Expected | Pass/Fail |
| --- | --- | --- | --- | --- |
| Global / Browser mode | Desktop-only banner | Open `dist/index.html` or Vite dev URL in a plain browser | Shows "Desktop app required" banner with no fake data | |
| Home (`/`) | Drives, CPU, RAM, disk, uptime, OS | Launch DiskPilot on Windows and inspect Home | Real drives, used/free bytes, live CPU/RAM %, real OS name & uptime | |
| Home (`/`) | Quick-access folders & recent files | Open Home and click Desktop/Downloads/Documents | Opens real Windows user folders and recent files | |
| Storage -> Drives | Drive inventory & SMART summary | Open `/storage/drives` | Lists real physical/logical volumes (C:, D:, USB) with free/used space | |
| Storage -> Analyzer | Folder tree & largest files worker | Select a folder and run Analyze | Worker streams progress, can cancel, shows real folder sizes & top files | |
| Storage -> Breakdown | Category space split | Open `/storage/breakdown` after analyzing | Shows real Apps/Media/System/Other byte breakdown | |
| Storage -> Forecast | Linear regression forecast | Open `/storage/forecast` after 2+ days of samples | Shows real daily growth slope and projected full date | |
| Storage -> Cleanup | Junk scanner & cleaner | Run scan on Temp / browser caches, confirm clean | Shows real reclaimable bytes; respects path guard; logs freed bytes | |
| Storage -> Cleanup -> Dev caches | `node_modules` / `target` / `venv` scan | Scan a dev folder | Lists real cache folders with sizes | |
| Storage -> Cleanup -> Recycle Bin | List & empty Recycle Bin | Put a test file in Recycle Bin, open page, empty | Lists item with real size, empties after confirm | |
| Storage -> Duplicates | 3-stage duplicate scan worker | Put 2 identical test files in a folder, run scan | Finds duplicate via size -> partial hash -> full hash; shows reclaimable size | |
| Storage -> Leftovers | Leftover files & registry scan | Open `/storage/leftovers` and run Scan | Detects leftover folders/registry entries; backs up registry before clean | |
| Files -> Explorer | Browse, back/forward, breadcrumb | Navigate C:\Users, go back/forward, click breadcrumb | Lists real files/folders with sizes, types, modified dates | |
| Files -> Explorer | New folder, rename, copy, move, delete | Create test folder, rename, copy, move, delete | Real filesystem changes; delete goes to Recycle Bin (`shell.trashItem`) | |
| Files -> Explorer | Open & reveal in Explorer | Double-click / Open / Reveal in Explorer | Opens with default Windows app or highlights in Explorer | |
| Files -> Search | Recursive streamed search worker | Search filename inside Documents/Downloads | Streams real matches progressively; cancel stops worker immediately | |
| Files -> Auto-arrange | Preview, apply, undo | Create rule on test folder, preview, apply, undo | Shows planned moves with conflict flags; undo restores original paths | |
| Files -> Downloads | Real HTTP download | Paste a real HTTPS file URL and start | Downloads to disk with live speed, pause/resume, cancel, remove | |
| Performance -> Overview | Live CPU per core, RAM, disk I/O, net | Watch charts for 10+ seconds | Real `systeminformation` metrics pushed over IPC | |
| Performance -> Processes | Process list, sort, search, end | Sort by RAM/CPU, search notepad.exe, end process | Real PIDs/names; confirmation required before terminating | |
| Performance -> Startup | Startup entries list & toggle | Open `/performance/startup`, toggle non-critical item | Reads Registry Run keys & Startup folder; persists toggle | |
| Performance -> Users | Active Windows sessions | Open `/performance/users` | Lists real sessions (`quser` fallback if restricted) | |
| Performance -> Services | Windows services list & actions | Open `/performance/services` | Lists real services; start/stop/restart shows UAC error if non-admin | |
| Apps -> Installed | Registry uninstall list | Open `/apps/installed` | Lists real installed programs from HKLM/HKCU Uninstall keys | |
| Apps -> Updates | `winget` update check | Open `/apps/updates` | Returns real outdated packages if `winget` is installed | |
| Apps -> Debloat | Appx package list | Open `/apps/debloat` | Lists real installed Appx packages; removal requires confirm/admin | |
| Network -> Usage | Live usage & data limit | Set a data limit, reload app | Limit persists in `electron-store`; usage reflects real adapter counters | |
| Network -> Connections | Active TCP/UDP connections | Open `/network/connections` | Lists real processes, remote IPs, ports, states | |
| Network -> Firewall | Windows Firewall rules | Open `/network/firewall` | Lists real rules; toggle/add uses `netsh` | |
| Network -> Speed test | Cloudflare speed probe | Click Run speed test | Measures real ping, jitter, download, and upload Mbps | |
| Network -> Uptime | Gateway/DNS ping events | Open `/network/uptime` | Records real ping latency and drops | |
| System -> Overview & Specs | Hardware inventory & BIOS | Open `/system/overview`, `/system/bios`, `/system/memory` | Displays real CPU, RAM slots, motherboard, BIOS, GPU, displays | |
| System -> Battery | Charge, health %, cycles | Open `/system/battery` on a laptop | Shows real battery percent/cycles or clean empty state on desktop | |
| System -> Temperature | Real sensor readings | Open `/system/temperature` | Shows real CPU/GPU/SSD temps if exposed by hardware, else unavailable state | |
| Security -> Startup Audit | Signature check | Open `/security/startup` | Runs Authenticode signature check cleanly without crashing | |
| Security -> Permissions | Camera/Mic/Location privacy | Open `/security/permissions` | Reads `CapabilityAccessManager` Registry keys | |
| Security -> USB Devices | Connected USB drives & eject | Plug in USB drive, open `/security/usb` | Lists real removable drive; eject attempts safe unmount | |
| Security -> Vault | AES-256-GCM encrypted folder | Create vault on test folder, lock/unlock | Encrypts/decrypts real files with scrypt-derived key | |
| Security -> Integrity | Streaming file hash checker | Pick a real file, calculate SHA-256/SHA-1/MD5 | Computes exact real hash matching `Get-FileHash` | |
| Automation -> Profiles | Windows power plans | Open `/automation/profiles` | Lists real plans from `powercfg /list`; activate runs `/setactive` | |
| Automation -> Rules & Maintenance | Scheduled rules & clean now | Save rule, click Run maintenance now | Persists in `electron-store`; runs real safe junk clean | |
| Automation -> Alerts | Thresholds & Electron notifications | Lower disk threshold below free % | Saves threshold and triggers native Windows notification | |
| Reports -> Action log & Export | Action history & export | Perform clean/move, export JSON/CSV/HTML/PDF | Saves real file via Windows Save Dialog; undo restores undoable moves | |
| Widgets | All 20 widget types | Add Disk, CPU/RAM, Temp, Recent, Quick actions | Every widget displays live data or real empty state; Quick actions invoke real IPC | |
| Settings | Theme, refresh rate, startup, tray | Toggle dark mode, refresh interval, tray close | Persists in `electron-store`; actually changes `nativeTheme`, interval, login item, tray behavior | |
| Safety / Path Guard | Block protected system paths | Attempt delete/clean on `C:\Windows` or `C:\Program Files` | Operation refused with clear error message; nothing modified | |

## Features Requiring Administrator Rights

Run DiskPilot elevated (or click Elevate when prompted) for full access to:

1. Cleaning `C:\Windows\SoftwareDistribution\Download` (Windows Update cache) and protected system temp files.
2. Starting, stopping, restarting, or changing startup type of Windows services (`sc` / `Set-Service`).
3. Enabling, disabling, or creating Windows Firewall rules (`netsh advfirewall`).
4. Disconnecting other Windows user sessions (`logoff` / `tsdiscon`).
5. Removing system/provisioned Appx packages (`Remove-AppxPackage`) and machine-wide uninstallers.
6. Modifying HKLM Registry Run startup entries and backing up/removing HKLM leftover keys.
7. Ejecting locked or system-managed USB volumes.
8. Reading raw SMART attributes from certain NVMe/SATA controllers and CPU package thermal sensors on restricted hardware.
9. Scheduling direct reboot into UEFI/BIOS firmware (`shutdown /r /fw`).
