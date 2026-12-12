## A Plugin for Student Platform for Anhui University

### 1. **What's this?**
   这是一个可以让你在**DeepSeek Harness**也能访问安大教务系统一些信息的小工具，目前的话支持查课表、空教室、考试和成绩。
### 2. **Installation**
   首先，把目录这些东西放在`DSH根目录/packages/extensions/tool-ahu-academic`，后面那个是建议名称。
   然后那两个`ps1`脚本放在根目录。
### 3. **License**
   GPL V3.0

### 4. 查询授权
每次访问教务账号都需要单独确认。即使是同一智能体重复查询，也不会复用上一次的单次许可。成绩查询的确认提示会说明成绩将返回给模型。拒绝、取消或缺少授权服务时不会发起新的本地查询。插件状态检查无需授权，不读取账号。

在 Node.js 24 上运行 `node --test tests/approval.test.mjs`。测试使用模拟的 DSH 工具注册和本地调用，不需要真实账号或 Windows 凭据库。
