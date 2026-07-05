# 用 Wrangler 发布到 Cloudflare Pages

这个项目已经整理为 Wrangler 发布方式，发布目录是 `dist-cloudflare/`，Cloudflare Pages 项目名是 `mycv`。

## 第一次使用

在普通终端里进入这个项目目录：

```bash
cd /Users/jing/Documents/Codex/simulation
```

如果你的终端有 `npm`，可以安装 Wrangler：

```bash
npm install -D wrangler
```

登录 Cloudflare：

```bash
npx wrangler login
```

浏览器会打开 Cloudflare 授权页面，登录并允许 Wrangler 访问即可。

## 发布网站

以后每次改完网站，只需要运行：

```bash
npm run deploy
```

这个命令会先同步最新文件到 `dist-cloudflare/`，再发布到 Cloudflare Pages。

## 如果终端没有 npm/npx

直接使用项目自带脚本：

```bash
cd /Users/jing/Documents/Codex/simulation
./deploy-cloudflare.sh login
./deploy-cloudflare.sh deploy
```

这个脚本会自动寻找 `wrangler`、`npx`，如果都没有，就使用 Codex 自带的 pnpm 来运行 Wrangler。

如果不想安装依赖，也可以直接运行：

```bash
npm run deploy:npx
```

## 发布后地址

- 主页：`https://jingslife.ccwu.cc/`
- 通用伪逆看板：`https://jingslife.ccwu.cc/pseudoinverse-dashboard`
- 角色向量 r / 对偶基 u 看板：`https://jingslife.ccwu.cc/role-dual-dashboard`
- SVD 视角理解伪逆看板：`https://jingslife.ccwu.cc/svd-pseudoinverse-dashboard`

## 注意

`dist-cloudflare/` 是线上发布目录。`npm run deploy` 和 `npm run deploy:npx` 都会自动同步常用网页文件。
