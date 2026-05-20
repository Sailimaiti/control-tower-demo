#!/bin/bash
# ============================================================
# 一键部署脚本 —— 支持 Vercel / Netlify / GitHub Pages
#
# 用法:
#   ./deploy.sh netlify    # ⭐ 最推荐，一行命令搞定
#   ./deploy.sh vercel     # 部署到 Vercel（需先初始化）
#   ./deploy.sh gh-pages   # 部署到 GitHub Pages（需有 GitHub 仓库）
#
# 首次使用任何平台前，都需要先登录:
#   npx netlify login       # Netlify
#   npx vercel login        # Vercel
#   gh auth login           # GitHub
# ============================================================

set -e

PROJECT_DIR="$(cd "$(dirname "$0")" && pwd)"
TARGET="${1:-}"

show_help() {
    echo "========================================"
    echo "  厂外物流控制塔 —— 一键部署"
    echo "========================================"
    echo ""
    echo "用法: ./deploy.sh <平台>"
    echo ""
    echo "  ./deploy.sh netlify     部署到 Netlify（推荐，纯静态直接传 dist/）"
    echo "  ./deploy.sh vercel      部署到 Vercel（自动识别 Vite 项目）"
    echo "  ./deploy.sh gh-pages    部署到 GitHub Pages"
    echo ""
    echo "首次使用需登录:"
    echo "  npx netlify login"
    echo "  npx vercel login"
    echo ""
}

if [ -z "$TARGET" ]; then
    show_help
    exit 0
fi

cd "$PROJECT_DIR"

# ---------- 前置检查 ----------
if ! command -v npm &> /dev/null; then
    echo "❌ 错误: 未找到 npm，请先安装 Node.js"
    exit 1
fi

# ---------- 构建 ----------
echo "========================================"
echo "📦 步骤 1/3: 执行构建..."
echo "========================================"
npm run build
echo "✅ 构建完成 → dist/"
echo ""

# ---------- 部署 ----------
case "$TARGET" in
    netlify)
        echo "========================================"
        echo "🚀 步骤 2/3: 部署到 Netlify..."
        echo "========================================"

        if ! command -v netlify &> /dev/null; then
            echo "⚠️  Netlify CLI 未安装，正在安装..."
            npm install -g netlify-cli
        fi

        # 检查是否已登录
        if ! netlify status &> /dev/null; then
            echo ""
            echo "❌ 未登录 Netlify，请先运行:"
            echo "   netlify login"
            echo ""
            exit 1
        fi

        echo ""
        echo "📤 正在上传 dist/ 到 Netlify..."
        netlify deploy --prod --dir=dist --message="deploy $(date +%Y%m%d-%H%M%S)"
        echo ""
        echo "✅ Netlify 部署完成！"
        ;;

    vercel)
        echo "========================================"
        echo "🚀 步骤 2/3: 部署到 Vercel..."
        echo "========================================"

        if ! command -v vercel &> /dev/null; then
            echo "⚠️  Vercel CLI 未安装，正在安装..."
            npm install -g vercel
        fi

        # 检查是否已登录
        if ! vercel whoami &> /dev/null; then
            echo ""
            echo "❌ 未登录 Vercel，请先运行:"
            echo "   vercel login"
            echo ""
            exit 1
        fi

        # 检查是否已初始化项目
        if [ ! -f ".vercel/project.json" ]; then
            echo "📁 首次部署，先初始化 Vercel 项目..."
            vercel --yes
            echo ""
        fi

        echo "📤 正在部署到 Vercel..."
        vercel --prod --yes
        echo ""
        echo "✅ Vercel 部署完成！"
        ;;

    gh-pages)
        echo "========================================"
        echo "🚀 步骤 2/3: 部署到 GitHub Pages..."
        echo "========================================"

        if ! command -v gh &> /dev/null; then
            echo "⚠️  GitHub CLI 未安装，正在通过 brew 安装..."
            brew install gh
        fi

        if ! gh auth status &> /dev/null; then
            echo ""
            echo "❌ 未登录 GitHub，请先运行:"
            echo "   gh auth login"
            echo ""
            exit 1
        fi

        # 确保有远程仓库
        if ! git remote get-url origin &> /dev/null; then
            echo ""
            echo "❌ 未配置 Git 远程仓库。"
            echo ""
            echo "请先创建 GitHub 仓库并关联:"
            echo "   gh repo create 控制塔系统 --public --source=. --remote=origin"
            echo "   git add ."
            echo "   git commit -m 'init'"
            echo "   git push -u origin main"
            echo ""
            exit 1
        fi

        # 确保代码已提交
        if [ -n "$(git status --porcelain)" ]; then
            echo "📤 检测到未提交的改动，自动提交..."
            git add .
            git commit -m "deploy $(date +%Y%m%d-%H%M%S)" || true
            git push origin main || true
            echo ""
        fi

        # 推送到 gh-pages 分支
        echo "📤 推送 dist/ 到 gh-pages 分支..."
        git subtree push --prefix dist origin gh-pages || {
            echo ""
            echo "⚠️  subtree push 失败，尝试强制更新..."
            git push origin `git subtree split --prefix dist main`:gh-pages --force
        }

        REPO_URL=$(git remote get-url origin)
        REPO_NAME=$(basename "$REPO_URL" .git)
        USER_NAME=$(echo "$REPO_URL" | sed -E 's/.*github\.com[:/]([^/]+).*/\1/')

        echo ""
        echo "✅ GitHub Pages 部署完成！"
        echo "🌐 访问地址: https://${USER_NAME}.github.io/${REPO_NAME}/"
        ;;

    *)
        echo "❌ 错误: 不支持的部署目标: $TARGET"
        show_help
        exit 1
        ;;
esac

echo ""
echo "========================================"
echo "  🎉 部署完成！"
echo "========================================"
