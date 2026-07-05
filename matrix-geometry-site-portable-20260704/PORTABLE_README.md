# 矩阵计算空间意义学习站 - 便携版说明

## 如何在另一台电脑上使用

1. 解压 `matrix-geometry-site-portable.zip`。
2. 打开解压后的文件夹。
3. 双击 `index.html`，用浏览器打开主页。
4. 主页上有三个看板入口：
   - Moore-Penrose 伪逆看板
   - 角色向量 r / 对偶基 u 看板
   - SVD 视角理解伪逆看板

## 是否需要安装软件

不需要。这个网站是纯静态网页，HTML、CSS、JavaScript 都已经包含在文件夹中。

## 文件结构

- `index.html`：矩阵学习主页。
- `home.css`、`home.js`：主页样式和交互。
- `pseudoinverse-dashboard.html`：通用 Moore-Penrose 伪逆看板。
- `styles.css`、`script.js`：通用伪逆看板样式和交互。
- `role-dual-dashboard.html`：角色向量 r / 对偶基 u 看板。
- `role-dual-dashboard.css`、`role-dual-dashboard.js`：角色/对偶基看板样式和交互。
- `svd-pseudoinverse-dashboard-standalone.html`：SVD 视角理解伪逆单文件看板。
- `dist-cloudflare/`：可上传到 Cloudflare Pages 的发布目录。
- `cloudflare-pages-matrix-site.zip`：可直接上传 Cloudflare Pages 的发布包。

## 注意

如果只是在另一台电脑上学习和演示，打开 `index.html` 就可以。
如果要重新部署到 Cloudflare Pages，上传 `cloudflare-pages-matrix-site.zip` 或 `dist-cloudflare/` 中的内容即可。
