# 内容维护入口

网站内容现在直接从 Markdown 生成，无需修改 JavaScript 数组。本文件是维护说明，不会显示在网站上。

| 要修改的内容 | 文件 |
| --- | --- |
| 预览条数、站点描述、部署地址、页脚署名、源码下载 | [site.md](site.md) |
| 主页栏目顺序与显示 | [home.md](home.md) |
| 姓名、联系方式 | [profile.md](profile.md) |
| 教育背景与课程 | [education.md](education.md) |
| 技能 | [skills.md](skills.md) |
| 荣誉与奖项 | [honors-and-awards.md](honors-and-awards.md) |
| 论文 | [publications.md](publications.md) |
| 项目 | `projects/` 中每个项目一份 `.md` |
| 工作经历 | `work-experience/` 中每段经历一份 `.md` |
| 课外活动 | `extracurricular-activities/` 中每项活动一份 `.md` |
| 笔记 | 项目根目录的 `notes/` 中每篇一份 `.md` |

联系方式在 [profile.md](profile.md) 中维护。删除某个联系方式字段的整行即可隐藏；要添加第五项或更多链接，在末尾的 `---` 后追加 `## Contacts`，下面每行写 `- [LinkedIn](https://www.linkedin.com/in/your-handle/)` 这样的 Markdown 链接。支持 HTTP(S)、`mailto:` 和 `tel:`。窄屏会根据文字宽度均衡换行，空间足够时三项同一行、四项 2＋2、五项 3＋2，末行居中。

要调整 SKILLS、PUBLICATIONS 等整个栏目的位置，请编辑 [home.md](home.md)，上下移动对应的 `- skills`、`- publications` 等完整行。删除某一行即可隐藏对应栏目，加回即可恢复；例如删除 `- skills` 隐藏技能栏。只影响主页显示，分类页和详情页仍会生成。每个英文标识最多出现一次；重复、拼错或行格式错误会停止构建并报告文件名。清空文件会隐藏所有主页栏目，保留公共页眉和页脚。栏目内条目排序仍由各篇文件的 `order` 控制。主页 NOTES 的打印隐藏规则不受栏目位置影响。更新后请重启一次旧版预览服务，之后保存内容会自动构建并刷新浏览器。

可以先试改 [导电混凝土项目](projects/conductive-concrete-example.md)：

1. `title` 是项目名称，`dates` 是右侧时间，`order` 越小越靠前。
2. `## Summary` 下的列表用于主页和 View all 分类列表。
3. 其他内容是详情页正文，可以自由增减章节、图片、公式和链接。
4. 通过 `npm run dev` 启动服务后，保存内容会自动构建并刷新浏览器；直接打开 HTML 文件时，先手动运行 `npm run build`。

新增项目可复制 `templates/project.md` 到 `content/projects/my-project.md`；工作经历和活动分别有 `templates/work-experience.md`、`templates/activity.md`。模板不会自动出现在网站中，复制到对应内容目录才会生成页面。

文件名就是页面地址中的 id，使用小写英文、数字和连字符。网站统一使用英文，文档中的字段名请保留，字段值与正文可替换。

图片都使用 `![Image description](assets/images/your-image.png)`。行内公式使用 `$...$`，独立公式使用 `$$...$$`。更多字段、完整格式及运行命令见根目录[中文说明](../README.zh-CN.md)或 [English README](../README.md)。

PDF 放到 `assets/documents/`，正文写作 `[Open PDF](assets/documents/pdf-link-test.pdf)`，也可以使用完整 HTTPS 地址链接外部 PDF。路径从 `assets/` 开始，无需手写 `../../`。[测试笔记](../notes/media-math-test.md)第 7 节提供了可点击示例。开发服务会递归监听附件目录，深层附件单独变化也会自动重建并刷新。

常用设置在 [site.md](site.md) 中：`notesLimit`、`honorsLimit`、`awardsLimit` 控制主页预览条数，默认都是 `5`；`description` 控制默认描述，`siteUrl` 填完整部署地址，`footerName` 控制页脚署名。`downloadNoteSource: false` 同时取消笔记下载入口和生成的源码文件。

笔记只需填写 `title` 和 `date`，`summary` 可省略，系统会从正文提取摘要。笔记、项目、工作经历、课外活动在元数据中添加 `draft: true` 即可不发布，改回 `false` 或删除字段即可恢复。教育和论文条目也支持 `draft`；技能与奖项表格行不支持。草稿不进入生成页面或笔记源码下载，但公共源码仓库和 `assets/` 附件不受此开关控制。

笔记之间可以直接写 `[Other note](other-note.md#results)`；从笔记链接到项目写 `[Project](../content/projects/my-project.md#results)`。路径相对于当前 Markdown 文件，构建时会转换成网页链接。不要让已发布内容链接到草稿或已删除的文件。

可以删除演示内容，检查脚本不再要求保留演示笔记；删除时也要修正其余文档中的相关链接。字段拼写或格式错误会报告源文件、字段及可用写法。构建失败时保留上一版页面，预览页显示错误，修正保存后自动恢复。
