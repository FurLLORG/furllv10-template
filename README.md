# furllv10-template

FurLLV10，魔方业务系统V10的React前台模板，包含官网与会员中心。

基于satnaing/shadcn-admin二次开发，技术栈为Vite、React 19、TypeScript、Tailwind CSS v4、shadcn/ui、TanStack Router/Query/Table、Zustand与axios。

> [!NOTE]
> 
> 未做适配的插件等内容可能会显示有问题，为本模板的特殊性造成的，若您想请求适配，请在issue提交，并且附上插件等的链接（只接受开源项目）。或者若您有意愿可以提交PR合并

> 大部分内容为使用AI进行开发。使用前请悉知
> 
> 手机端适配有一点小问题，请悉知

**计划**

- [x] UI优化

- [ ] SEO优化

- [ ] 多语言支持

- [ ] 首页加载信息优化

## 前置插件

必须安装 [`furllv10-home-plugin`](https://github.com/FurLLORG/furllv10-home-plugin)：

```
public/plugins/addon/furll_home/
```

## 安装教程

### 待更新。

## demo

**https://demo.furdev.cn 账号demo@furdev.cn密码demo1145**

### 

## 当前已支持的插件

| 插件名称 | 开发者 | 链接  | 最后适配插件版本 | 时间  | 适配状态 |
| ---- | --- | --- | -------- | --- | ---- |
|      |     |     |          |     |      |
|      |     |     |          |     |      |

## 页面展示

### 官网

| 首页（经典）                   | 首页（视频 Hero）                   |
| ------------------------ | ----------------------------- |
| ![首页（经典）](img/root1.png) | ![首页（视频 Hero）](img/root2.png) |

### 会员中心

| 首页                      | 产品购买                      |
| ----------------------- | ------------------------- |
| ![会员中心首页](img/home.png) | ![产品购买](img/goodlist.png) |

| 商品选配                   | 我的产品                         |
| ---------------------- | ---------------------------- |
| ![商品选配](img/goods.png) | ![我的产品](img/crossmodule.png) |

| 产品详情                           | 资源中心                  |
| ------------------------------ | --------------------- |
| ![产品详情](img/productdetail.png) | ![资源中心](img/news.png) |

| 工单中心                    |
| ----------------------- |
| ![工单中心](img/ticket.png) |

## 开发

```bash
pnpm install
pnpm dev
```

`pnpm dev`把`/console/v1`代理到`.env`中的`VITE_API_PROXY_TARGET`。

## 构建

```bash
./release.sh
```

脚本交互式询问站点信息与版权/备案信息并写入`.env`，然后构建并分发到`public/`。`VITE_FILING_*`会直接写死在产物HTML的版权/备案块里，留空的项不显示。也可手动执行：

```bash
pnpm build
node deploy.mjs
```

产物按以下目录合并到魔方系统的`public/`：

- `web/FurLLV10/`
- `clientarea/template/pc|mobile/FurLLV10/`
- `cart/`
- `home/template/pc|mobile/FurLLV10/`
- `images/`

## 配置

| 变量                            | 说明            |
| ----------------------------- | ------------- |
| `VITE_API_PROXY_TARGET`       | 开发代理目标        |
| `VITE_APP_SITE_NAME`          | 站点名兜底         |
| `VITE_APP_TITLE`              | 浏览器标题         |
| `VITE_APP_DESCRIPTION`        | SEO描述         |
| `VITE_APP_KEYWORDS`           | SEO关键词        |
| `VITE_TOAST_POSITION`         | 提示位置          |
| `VITE_FORCE_OFFICIAL_GOODS`   | 强制官方商品选配，默认1  |
| `VITE_FORCE_OFFICIAL_CONSOLE` | 强制官方产品管理，默认1  |
| `VITE_FILING_COPYRIGHT`       | 版权信息（写死在HTML） |
| `VITE_FILING_TELECOM`         | IDC/ISP证号     |
| `VITE_FILING_TELECOM_LINK`    | IDC/ISP证号链接   |
| `VITE_FILING_ICP`             | 网站备案号         |
| `VITE_FILING_ICP_LINK`        | 网站备案号链接       |
| `VITE_FILING_POLICE`          | 公安备案号         |
| `VITE_FILING_POLICE_LINK`     | 公安备案号链接       |

## 部署

构建产物上传到站点`public/`对应目录，后台主题全部切换为`FurLLV10`。生产环境API走同域`/console/v1`，无需配置代理。

## 说明

模板已进入维护冻结阶段，可自行fork维护。首页轮播图为AI生成的示意图，请替换为自己的素材。近期可能会进行更新（2026年12月5日）

## License

MIT，见`LICENSE`。上游许可证见`LICENSE-shadcn-admin`，署名见`NOTICE`。
