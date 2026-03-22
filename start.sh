#!/bin/bash

# 丝绸之路贸易游戏启动脚本

echo "🚀 启动丝绸之路贸易游戏..."

# 检查Python3是否可用
if command -v python3 &> /dev/null; then
    echo "✅ 检测到 Python3"
else
    echo "❌ 未检测到 Python3，请先安装 Python3"
    exit 1
fi

# 检查是否已经在运行
if lsof -ti:8080 &> /dev/null; then
    echo "⚠️  端口8080已被占用，尝试停止现有进程..."
    pkill -f "python3 -m http.server 8080"
    sleep 2
fi

# 启动HTTP服务器
echo "🌐 启动HTTP服务器 (端口: 8080)..."
python3 -m http.server 8080 &

# 等待服务器启动
sleep 3

# 检查服务器是否正常运行
if curl -s -o /dev/null -w "%{http_code}" http://localhost:8080/ | grep -q "200"; then
    echo "✅ 服务器启动成功！"
    echo ""
    echo "🎮 游戏访问地址："
    echo "   http://localhost:8080"
    echo ""
    echo "📱 在其他设备上访问："
    echo "   http://$(hostname -I | awk '{print $1}'):8080"
    echo ""
    echo "🛑 停止服务器：按 Ctrl+C"
    echo ""
    
    # 保持脚本运行
    wait
else
    echo "❌ 服务器启动失败，请检查端口8080是否被占用"
    exit 1
fi