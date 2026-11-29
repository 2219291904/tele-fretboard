@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo 正在启动 Tele 枫木指板本地预览服务器 (http://127.0.0.1:8080) ...
echo 关闭此黑色窗口即可停止服务。
start "" "http://127.0.0.1:8080/index.html"
python -m http.server 8080 --bind 127.0.0.1
