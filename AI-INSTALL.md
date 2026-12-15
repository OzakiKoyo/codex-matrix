# AI-assisted installation

Copy this request into a local coding assistant with Windows access.

> Install Codex Matrix from this extracted repository for my Windows user. Read README.md and inspect the scripts. Confirm Windows x64, the OpenAI.Codex Store package, app\ChatGPT.exe and the existing CODEX_HOME/config.toml (default ~/.codex/config.toml). Keep all credentials and conversation files private. Explain the loopback debugging exposure first. Run .\Install.cmd -NoLaunch from the repository root. Add -Intro only if requested. Do not kill the active app, disable security controls, change startup settings or replace other shortcuts. Check the exit code, desktop shortcut target, font registration, runtime executables, appearance snapshot and the three configured colors. Do not print the full configuration. If Codex is running, tell me to quit it from the tray and reopen Codex Matrix Rain after saving work. Otherwise launch the shortcut. Report what was verified and whether live rain was actually seen. To revert on request, quit Codex first and use Restore.cmd. Do not delete shared fonts.

For a dry run use `powershell.exe -NoProfile -File .\Setup.ps1 -TestInstall` and then repeat with `-TestInstall -Restore`. This downloads runtimes and creates a test shortcut and configuration under %TEMP%\CodexMatrix-Installer-Test. It skips font registration and does not launch Codex. Use an empty test directory.

---

## AI 安装指南

将下面的要求交给能操作本机 Windows 的 AI 助手。

> 请为当前 Windows 用户安装解压目录中的 Codex Matrix。先阅读 README.md 和脚本，确认 Windows x64、OpenAI.Codex 商店包、app\ChatGPT.exe 和现有 CODEX_HOME/config.toml（默认 ~/.codex/config.toml）。不要公开凭据或聊天文件。先说明本机调试端口的风险。在项目根目录执行 .\Install.cmd -NoLaunch，仅在我要求开场动画时追加 -Intro。不要强制结束正在运行的应用、关闭安全控制、修改开机启动项或覆盖其他快捷方式。核对退出码、桌面快捷方式目标、字体注册、运行环境、外观备份和三项配色，不要输出完整配置。若 Codex 正在运行，提醒我保存工作、从系统托盘完全退出，再打开 Codex Matrix Rain。否则直接启动快捷方式。说明已验证的项目和是否实际看到字符雨。如需还原，先退出 Codex，再运行 Restore.cmd，不要删除其他应用共用的字体。

隔离测试可运行 `powershell.exe -NoProfile -File .\Setup.ps1 -TestInstall`，然后追加 `-Restore` 再运行一次。测试会下载运行环境，并在 %TEMP%\CodexMatrix-Installer-Test 中创建测试快捷方式和配置，不注册字体、不启动 Codex。请使用空的测试目录。
