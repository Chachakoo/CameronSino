(function () {
  const legacy = {
    "WMS-0106": "#/audit", "WMS-0201": "#/home", "WMS-2001": "#/home",
    "WMS-0304": "#/products",
    "WMS-0403": "#/schemes", "WMS-0405": "#/scan", "WMS-2705": "#/scan",
    "WMS-0501": "#/asn", "WMS-0502": "#/asn", "WMS-0503": "#/asn", "WMS-0504": "#/asn", "WMS-0505": "#/asn",
    "WMS-0506": "#/inbound", "WMS-0509": "#/opening"
  };
  const groups = [
    ["工作台", ["WMS-2001"]],
    ["基础资料", {
      subgroups: [
        ["仓储资料", ["WMS-0301", "WMS-0302", "WMS-0303"]],
        ["产品资料", ["WMS-1603", "WMS-0305", "WMS-0307", "WMS-0308"]],
        ["包装资料", ["WMS-0401", "WMS-2101", "WMS-0402", "WMS-0409"]],
        ["产品业务属性", ["WMS-0306", "WMS-0309", "WMS-2103"]],
        ["作业设备", ["WMS-0310", "WMS-2104"]],
        ["客户资料", ["WMS-1601", "WMS-1602"]]
      ]
    }],
    ["入库管理", {
      subgroups: [
        ["采购入库", ["WMS-2201", "WMS-2202", "WMS-2203", "WMS-2204", "WMS-2205"]],
        ["生产入库", ["WMS-0506", "WMS-2206"]],
        ["贴标协同", ["WMS-0707", "WMS-0701", "WMS-0704"]],
        ["其他入库", ["WMS-0507", "WMS-2207", "WMS-0508"]],
        ["入库明细", ["WMS-2208", "WMS-2209"]]
      ]
    }],
    ["出库管理", {
      subgroups: [
        ["销售出库", ["WMS-2301", "WMS-2302", "WMS-2303"]],
        ["生产领料出库", ["WMS-2304", "WMS-2305", "WMS-2306"]],
        ["其他出库", ["WMS-2307", "WMS-2308", "WMS-0822"]],
        ["出库明细", ["WMS-2309", "WMS-2310"]]
      ]
    }],
    ["调拨管理", ["WMS-0901", "WMS-0902", "WMS-0903", "WMS-0904", "WMS-2401"]],
    ["库存管理", {
      subgroups: [
        ["库存查询", ["WMS-2501", "WMS-2502", "WMS-2503", "WMS-0602"]],
        ["库存作业", ["WMS-0604", "WMS-2504", "WMS-0605"]],
        ["库存盘点", ["WMS-2505", "WMS-2506", "WMS-2507"]],
        ["库存调整", ["WMS-0608", "WMS-2508"]],
        ["库存初始化", ["WMS-2509"]],
        ["物料库存", ["WMS-0609", "WMS-2510", "WMS-2511"]]
      ]
    }],
    ["质量与异常管理", {
      subgroups: [
        ["退货管理", ["WMS-1501", "WMS-1004"]],
        ["不良品管理", ["WMS-1003", "WMS-2601"]],
        ["仓储异常", ["WMS-1001", "WMS-1002", "WMS-1006"]]
      ]
    }],
    ["合规与追溯", {
      subgroups: [
        ["DG危险品管理", ["WMS-1101", "WMS-1102", "WMS-1103"]],
        ["DPP协同", ["WMS-1201", "WMS-1202", "WMS-1203", "WMS-1204", "WMS-1205"]],
        ["产品追溯", ["WMS-2801", "WMS-1005", "WMS-0603"]]
      ]
    }],
    ["报表中心", ["WMS-1302", "WMS-1303", "WMS-1301", "WMS-2802", "WMS-1305", "WMS-2803"]],
    ["系统管理", ["WMS-0105", "WMS-2901", "WMS-0106", "WMS-2902", "WMS-0103", "WMS-0107", "WMS-1401", "WMS-1406"]]
  ];
  const menuNames = {
    "WMS-2001": "仓库运营工作台",
    "WMS-2002": "多仓库存总览",
    "WMS-2003": "异常预警中心",
    "WMS-2004": "个人任务",
    "WMS-0301": "仓库管理",
    "WMS-0302": "库区管理",
    "WMS-0303": "库位管理",
    "WMS-0311": "仓储结构总览",
    "WMS-1603": "产品档案",
    "WMS-0305": "产品规格与尺寸",
    "WMS-0307": "组合品管理",
    "WMS-0308": "产品条码管理",
    "WMS-0401": "包材档案",
    "WMS-2101": "包材分类",
    "WMS-0405": "扫码即查包装",
    "WMS-2102": "包材档案",
    "WMS-0306": "客户标/OEM标规则",
    "WMS-0309": "DG危险品属性",
    "WMS-2103": "产品特殊仓储属性",
    "WMS-0310": "PDA设备",
    "WMS-2104": "拣货车及相关设备",
    "WMS-1601": "客户管理",
    "WMS-1602": "客户标识",
    "WMS-2201": "到货预约",
    "WMS-2202": "到货登记",
    "WMS-2203": "收货管理",
    "WMS-2204": "待检库存",
    "WMS-2205": "上架管理",
    "WMS-0501": "采购入库",
    "WMS-0506": "生产完工入库",
    "WMS-0701": "贴标工单",
    "WMS-0702": "贴标领料",
    "WMS-0703": "标签打印",
    "WMS-0704": "贴码绑定",
    "WMS-0705": "贴标QC装箱",
    "WMS-0706": "贴标成品入库",
    "WMS-0707": "贴标工单作业",
    "WMS-2206": "生产退料入库",
    "WMS-0507": "销售退货入库",
    "WMS-2207": "截单回库",
    "WMS-0508": "其他入库",
    "WMS-2208": "入库单查询",
    "WMS-2209": "入库记录查询",
    "WMS-2301": "B2B出库",
    "WMS-2302": "B2D出库",
    "WMS-2303": "FBA出库",
    "WMS-0820": "销售出库",
    "WMS-2304": "生产领料需求",
    "WMS-2305": "生产领料执行",
    "WMS-2306": "领料记录",
    "WMS-0821": "生产领料出库",
    "WMS-2307": "样品出库",
    "WMS-2308": "报废出库",
    "WMS-0822": "其他出库",
    "WMS-2309": "出库单查询",
    "WMS-2310": "出库记录查询",
    "WMS-0901": "调拨计划",
    "WMS-0902": "调拨出库",
    "WMS-0903": "在途管理",
    "WMS-0904": "调拨入库",
    "WMS-2401": "调拨差异与对账",
    "WMS-0610": "在途库存",
    "WMS-2501": "多仓库存查询",
    "WMS-2502": "SKU库存查询",
    "WMS-2503": "批次库存查询",
    "WMS-0601": "库存查询",
    "WMS-0602": "箱库存查询",
    "WMS-0604": "移库管理",
    "WMS-2504": "库位调整",
    "WMS-0605": "库存冻结与解冻",
    "WMS-2505": "盘点计划",
    "WMS-2506": "盘点任务",
    "WMS-2507": "盘点差异处理",
    "WMS-0606": "库存盘点",
    "WMS-0608": "库存调整单",
    "WMS-2508": "库存调整记录",
    "WMS-2509": "期初库存导入",
    "WMS-0609": "包材库存",
    "WMS-2510": "标签库存",
    "WMS-2511": "其他物料库存",
    "WMS-2701": "包材档案",
    "WMS-2702": "包装方案",
    "WMS-2703": "包装方案推荐与匹配",
    "WMS-2704": "包装方案导入与审核",
    "WMS-2705": "扫码即查包装",
    "WMS-2706": "混装包装计算",
    "WMS-2707": "包装分析",
    "WMS-0402": "包装方案",
    "WMS-0409": "产品包装BOM",
    "WMS-1501": "客户退货管理",
    "WMS-1502": "签收管理",
    "WMS-1503": "清点管理",
    "WMS-1504": "检测管理",
    "WMS-1505": "报废管理",
    "WMS-1506": "费用管理",
    "WMS-1004": "供应商退货管理",
    "WMS-1003": "不良品库存",
    "WMS-2601": "不良品处理",
    "WMS-1001": "出库异常管理",
    "WMS-1002": "订单截单管理",
    "WMS-1006": "作业留证",
    "WMS-1101": "DG出库合规校验",
    "WMS-1102": "DG标签与文件",
    "WMS-1103": "危险品库存隔离",
    "WMS-1201": "DPP码池接收与分配",
    "WMS-1202": "EU仓出库DPP拦截",
    "WMS-1203": "出库扫码绑定订单与客户",
    "WMS-1204": "退货/报废/作废码状态回写",
    "WMS-1205": "历史库存补码",
    "WMS-2801": "批次追溯",
    "WMS-1005": "序列号追溯",
    "WMS-0603": "出入库记录追溯",
    "WMS-1302": "入库报表",
    "WMS-1303": "出库报表",
    "WMS-1301": "库存报表",
    "WMS-2802": "库龄与周转分析",
    "WMS-1305": "作业效率分析",
    "WMS-2803": "质量异常分析",
    "WMS-0105": "用户管理",
    "WMS-2901": "角色权限",
    "WMS-0106": "操作日志",
    "WMS-2902": "编码规则",
    "WMS-0103": "打印模板",
    "WMS-0107": "多语言与时区",
    "WMS-1401": "系统接口",
    "WMS-1406": "消息通知"
  };
  const hashGroup = {
    "#/home": "工作台",
    "#/f/WMS-0501": "入库管理",
    "#/f/WMS-0820": "出库管理",
    "#/f/WMS-0821": "出库管理",
    "#/f/WMS-0402": "基础资料",
    "#/f/WMS-0409": "基础资料",
    "#/f/WMS-0405": "基础资料",
    "#/scan": "基础资料",
    "#/f/WMS-2102": "基础资料",
    "#/f/WMS-2701": "基础资料",
    "#/f/WMS-2702": "基础资料",
    "#/f/WMS-2703": "基础资料",
    "#/f/WMS-2704": "基础资料",
    "#/f/WMS-2705": "基础资料",
    "#/f/WMS-2706": "基础资料",
    "#/f/WMS-2707": "基础资料",
    "#/f/WMS-0601": "库存管理",
    "#/f/WMS-0606": "库存管理",
    "#/f/WMS-0607": "工作台",
    "#/f/WMS-0610": "调拨管理",
    "#/f/WMS-1502": "质量与异常管理",
    "#/f/WMS-1503": "质量与异常管理",
    "#/f/WMS-1504": "质量与异常管理",
    "#/f/WMS-1505": "质量与异常管理",
    "#/f/WMS-1506": "质量与异常管理",
    "#/f/WMS-0701": "入库管理",
    "#/f/WMS-0702": "入库管理",
    "#/f/WMS-0703": "入库管理",
    "#/f/WMS-0704": "入库管理",
    "#/f/WMS-0705": "入库管理",
    "#/f/WMS-0706": "入库管理",
    "#/f/WMS-0707": "入库管理"
  };
  function routeItem(id) {
    if (id === "WMS-2001") return ["#/home", menuNames[id] || "仓库运营工作台"];
    const f = (window.WMS_FEATURES || []).find((x) => x.id === id);
    return ["#/f/" + id, menuNames[id] || (f && f.name) || id];
  }
  window.WMS_LEGACY_HASH = legacy;
  window.WMS_MENU_NAMES = menuNames;
  window.WMS_HASH_GROUP = hashGroup;
  window.WMS_TITLE = function (id) {
    const hash = location.hash || "";
    const cur = hash.indexOf("#/f/") === 0 ? hash.slice(4) : (hash === "#/home" || hash === "" ? "WMS-2001" : "");
    if (cur && menuNames[cur]) return menuNames[cur];
    if (id && menuNames[id]) return menuNames[id];
    const f = (window.WMS_FEATURES || []).find((x) => x.id === id);
    return (f && f.name) || id || "";
  };
  window.WMS_ROUTES = groups.map(([name, spec]) => {
    if (name === "工作台") return [name, [["#/home", "工作台"]]];
    if (Array.isArray(spec)) return [name, spec.map(routeItem)];
    const items = spec.subgroups.flatMap(([, ids]) => ids.map(routeItem));
    items.subgroups = spec.subgroups.map(([sub, ids]) => [sub, ids.map(routeItem)]);
    return [name, items];
  });
  const groupMeta = {
    工作台: { id: "workbench", icon: "workbench" },
    基础资料: { id: "master", icon: "master" },
    入库管理: { id: "inbound", icon: "inbound" },
    出库管理: { id: "outbound", icon: "outbound" },
    调拨管理: { id: "transfer", icon: "transfer" },
    库存管理: { id: "inventory", icon: "inventory" },
    包装管理: { id: "packing", icon: "packing" },
    质量与异常管理: { id: "quality", icon: "quality" },
    合规与追溯: { id: "compliance", icon: "compliance" },
    报表中心: { id: "reports", icon: "reports" },
    系统管理: { id: "system", icon: "system" }
  };
  const subgroupIcons = {
    仓储资料: "warehouse",
    产品资料: "product",
    包装资料: "packdata",
    产品业务属性: "attrs",
    作业设备: "device",
    客户资料: "customer",
    采购入库: "purchase",
    生产入库: "produceIn",
    其他入库: "otherIn",
    入库明细: "inDetail",
    销售出库: "salesOut",
    生产领料出库: "pickOut",
    其他出库: "otherOut",
    出库明细: "outDetail",
    库存查询: "stockQuery",
    库存作业: "stockOps",
    库存盘点: "stockCount",
    库存调整: "stockAdjust",
    库存初始化: "stockInit",
    物料库存: "materialStock",
    退货管理: "returns",
    不良品管理: "defective",
    仓储异常: "exception",
    DG危险品管理: "dg",
    DPP协同: "dpp",
    产品追溯: "trace"
  };
  function pageNode(fid) {
    const item = routeItem(fid);
    return { id: fid, name: item[1], icon: "", path: item[0], children: [], permission: "" };
  }
  window.WMS_MENU_TREE = groups.map(([name, spec]) => {
    const meta = groupMeta[name] || { id: name, icon: "workbench" };
    const node = { id: meta.id, name, icon: meta.icon, path: "", permission: "", children: [] };
    if (name === "工作台") {
      node.children = [
        { id: "WMS-2001", name: "工作台", icon: "", path: "#/home", children: [], permission: "" }
      ];
      return node;
    }
    if (Array.isArray(spec)) node.children = spec.map(pageNode);
    else {
      node.children = spec.subgroups.map(([sub, ids]) => ({
        id: meta.id + ":" + sub,
        name: sub,
        icon: subgroupIcons[sub] || "",
        path: "",
        permission: "",
        children: ids.map(pageNode)
      }));
    }
    return node;
  });

  function ui() { return window.WMS_UI; }
  function feat(id) { return WMS_FEATURES.find((x) => x.id === id); }
  function head(id, body) {
    return ui().layout(window.WMS_TITLE(id), "", body);
  }
  function btn(label, op, extra) { return `<button type="button" class="btn" data-op="${op}" ${extra || ""}>${label}</button>`; }
  function opBtn(label, op, extra, bad) { return `<button type="button" class="linkish${bad ? " bad" : ""}" data-op="${op}" ${extra || ""}>${label}</button>`; }
  function val(id) { const el = document.getElementById(id); return el ? el.value : ""; }

  function labelPage(id) {
    const state = ui().state();
    const focus = {
      "WMS-0701": "接收 PMC 下发的贴标工单。示例工单 MOCN-261223-02 待接收。",
      "WMS-0702": "领料会扣减深圳1仓可用电池，并扣减产品盒和标签库存。",
      "WMS-0703": "打印生成 CS 标和 DPP 码预览，不连接标签机。",
      "WMS-0704": "打印后的 DPP 码要逐枚或整单绑定到工单。",
      "WMS-0705": "全部绑定后才能 QC 装箱。",
      "WMS-0706": "装箱完成后成品进入可用库存，并生成箱号。",
      "WMS-0707": "按工单状态查看贴标进度。"
    };
    const rows = state.labelOrders.map((o) => `<tr><td>${o.id}</td><td>${o.sourceSku}</td><td>${o.targetSku || o.sourceSku}</td><td>${o.qty}</td><td>${o.label}</td><td>${ui().statusTag(o.status)}</td><td>${(o.bound || []).length}</td><td>${o.carton || "—"}</td><td class="ops">
      ${o.status === "待接收" ? opBtn("接收工单", "labelAccept", `data-id="${o.id}"`) : ""}
      ${o.status === "待备料" ? opBtn("领料", "labelPick", `data-id="${o.id}"`) : ""}
      ${o.status === "待打印" ? opBtn("打印标签", "labelPrint", `data-id="${o.id}"`) : ""}
      ${o.status === "待绑定" ? opBtn("绑定已打印码", "labelBindAll", `data-id="${o.id}"`) : ""}
      ${o.status === "待QC装箱" ? opBtn("QC装箱入库", "labelFinish", `data-id="${o.id}"`) : ""}
    </td></tr>`);
    const bindOrder = (state.labelOrders.find((o) => o.status === "待绑定") || {}).id || "";
    const codes = state.dppCodes.filter((c) => c.status === "已打印" || (c.order && state.labelOrders.some((o) => o.id === c.order))).slice(0, 12);
    const progress = ["待接收", "待备料", "待打印", "待绑定", "待QC装箱", "已完成"].map((st) => `<div class="kpi"><div class="k">${st}</div><div class="v">${state.labelOrders.filter((o) => o.status === st).length}</div></div>`).join("");
    return head(id, `
      <div class="note">${focus[id] || ""} 流程：接收工单 → 领料 → 打印标签 → 绑定 DPP 码 → QC 装箱入库。打印只生成预览，不连接标签机。</div>
      ${id === "WMS-0707" || id === "WMS-0701" ? `<div class="grid kpis">${progress}</div>` : ""}
      ${ui().table(["工单", "原厂SKU", "成品SKU", "数量", "标签", "状态", "已绑定", "箱号", "操作"], rows)}
      <div class="toolbar block-gap"><input id="bindOrder" value="${bindOrder}" placeholder="工单号" /><input id="bindCode" placeholder="扫描或输入 DPP 码" /><button type="button" class="btn" data-op="labelBind">绑定</button><button type="button" class="btn secondary" data-op="labelBindAll" data-id="${bindOrder}">绑定本工单已打印码</button></div>
      ${ui().table(["DPP码", "状态", "工单"], codes.map((c) => `<tr><td>${c.code}</td><td>${c.status}</td><td>${c.order || "—"}</td></tr>`))}
    `);
  }

  function outboundPage(id) {
    const state = ui().state();
    const focus = {
      "WMS-0801": "B2B 出库单 B2B-CS0511-01 已从示例销售单接收，当前待拣货。",
      "WMS-0802": "B2B 按单拣货。点推进后进入待 QC。",
      "WMS-0803": "出货 QC 检查外观和数量。B2B 待 QC 时点推进。",
      "WMS-0804": "B2B 装箱按已审核三层方案计算整箱和尾箱。",
      "WMS-0805": "B2B 交接前要做 DG 和欧盟 DPP 校验。目的国德国，请填写 CS18650-000104。",
      "WMS-0806": "B2D 订单已接收。深圳单待组波，德国单待复核。",
      "WMS-0807": "在深圳1仓点生成波次，待组波订单进入待拣货。",
      "WMS-0808": "波次生成后，B2D 点推进完成拣货。",
      "WMS-0809": "二次分拣把波次订单播到播种墙格口。",
      "WMS-0810": "复核时扫描商品或 DPP 码。德国仓发往波兰必须填写 CS18650-000103。",
      "WMS-0811": "称重差异超过 5% 会拦截，通过后生成示例面单。",
      "WMS-0812": "待交接时点推进，扣减可用库存并回写示例运单。",
      "WMS-0813": "数量大于 1 的 B2D 订单可以拆成两个包裹。",
      "WMS-0814": "FBA 货件 FBA-DE-1008 已接收，当前待贴标。",
      "WMS-0815": "FBA 先贴 FNSKU，再进入装箱。",
      "WMS-0816": "装箱时校验单箱不超过 23kg、单边不超过 63.5cm。",
      "WMS-0817": "箱规通过后打印示例箱标并发运。"
    };
    const b2b = state.b2b.map((o) => `<tr><td>${o.id}</td><td>${o.so}</td><td>${o.customer}</td><td>${o.dest}</td><td>${o.sku}</td><td class="num">${o.qty}</td><td>${ui().statusTag(o.status)}</td><td class="ops">${o.status !== "已出库" ? opBtn("推进", "b2b", `data-id="${o.id}"`) : ""}</td></tr>`);
    const b2d = state.b2d.map((o) => `<tr><td>${o.id}</td><td>${o.so}</td><td>${o.wh}</td><td>${o.dest}</td><td>${o.sku}</td><td class="num">${o.qty}</td><td>${ui().statusTag(o.status)}</td><td class="ops">${o.status !== "已出库" && o.status !== "已取消" ? opBtn("推进", "b2d", `data-id="${o.id}"`) : ""}${opBtn("拆包", "split", `data-id="${o.id}"`)}</td></tr>`);
    const fba = state.fba.map((o) => `<tr><td>${o.shipment}</td><td>${o.fc}</td><td>${o.fnsku}</td><td>${o.sku}</td><td class="num">${o.qty}</td><td>${ui().statusTag(o.status)}</td><td>${o.plan ? o.plan.weight.toFixed(2) + "kg / " + o.plan.side + "cm" : "—"}</td><td class="ops">${o.status !== "已出库" ? opBtn("推进", "fba", `data-id="${o.id}"`) : ""}</td></tr>`);
    const slots = (state.wall && state.wall.slots) || [];
    return head(id, `
      <div class="note">${focus[id] || ""} 出库前会做 DG 校验。外部运单和面单是示例回写，不连接 TMS。</div>
      <div class="toolbar"><input id="shipCode" placeholder="出库复核 DPP 码" /><input id="shipWeight" placeholder="称重克数，可空" /><button type="button" class="btn" data-op="wave">生成 B2D 波次</button><button type="button" class="btn secondary" data-op="sow">播种到格口</button></div>
      <h2>B2B</h2>${ui().table(["出库单", "销售单", "客户", "目的国", "SKU", "数量", "状态", "操作"], b2b)}
      <h2 class="block-gap">B2D</h2>${ui().table(["出库单", "销售单", "仓库", "目的国", "SKU", "数量", "状态", "操作"], b2d)}
      <h2 class="block-gap">FBA</h2>${ui().table(["货件", "FC", "FNSKU", "SKU", "数量", "状态", "箱规", "操作"], fba)}
      <div class="panel section"><h2>播种墙 ${state.wall ? state.wall.id : "WALL-01"}</h2>${slots.length ? ui().table(["格口", "订单", "SKU", "数量"], slots.map((s) => `<tr><td>${s.slot}</td><td>${s.order}</td><td>${s.sku}</td><td class="num">${s.qty}</td></tr>`)) : ui().emptyHtml("播种墙还没有格口", "生成波次后，再把订单播到格口。")}</div>
    `);
  }

  function transferPage(id) {
    const state = ui().state();
    const focus = {
      "WMS-0901": "在深圳1仓创建调往海外仓的调拨计划。",
      "WMS-0902": "待出库时点推进，库存离开深圳并进入目的仓在途。",
      "WMS-0903": "在途时点推进，轨迹从订舱走到到仓。",
      "WMS-0904": "到仓后按箱号签收。箱号在出库后生成。",
      "WMS-0905": "签收数量与计划数量不一致时记入差异。"
    };
    return head(id, `
      <div class="note">${focus[id] || ""} 只有深圳1仓已贴标成品可调往海外仓。</div>
      <div class="form-grid panel"><label><span class="lbl">目的仓<span class="req">*</span></span><input id="trTo" value="WH001" /></label><label><span class="lbl">SKU<span class="req">*</span></span><input id="trSku" value="CS-18650-3000" /></label><label><span class="lbl">数量<span class="req">*</span></span><input id="trQty" value="12" /></label><label>签收箱号<input id="trCarton" placeholder="出库后自动带出" /></label><label>签收数量<input id="trRecv" value="48" /></label></div>
      <div class="toolbar list-actions block-gap">${btn("创建", "trCreate")}</div>
      ${ui().table(["调拨单", "从", "到", "SKU", "数量", "状态", "轨迹", "箱号", "操作"], state.transfers.map((t) => `<tr><td>${t.id}</td><td>${t.from}</td><td>${t.to}</td><td>${t.sku}</td><td class="num">${t.qty}</td><td>${t.status}</td><td>${t.node}</td><td>${(t.cartons || []).join(",") || "—"}</td><td class="ops">${t.status !== "已完成" ? opBtn("推进", "transfer", `data-id="${t.id}"`) : ""}${opBtn("登记差异", "trDiff", `data-id="${t.id}"`)}</td></tr>`))}
      ${ui().table(["调拨单", "计划", "签收", "差异", "状态"], (state.transferDiffs || []).map((d) => `<tr><td>${d.id}</td><td class="num">${d.plan}</td><td class="num">${d.received}</td><td class="num">${d.diff}</td><td>${d.status}</td></tr>`))}
    `);
  }

  function reportPage(id) {
    const state = ui().state();
    if (id === "WMS-1301") {
      const inn = state.ledger.filter((r) => r.qty > 0).reduce((n, r) => n + r.qty, 0);
      const out = state.ledger.filter((r) => r.qty < 0).reduce((n, r) => n + Math.abs(r.qty), 0);
      return head(id, `<div class="grid kpis"><div class="kpi"><div class="k">入库数量</div><div class="v">${inn}</div></div><div class="kpi"><div class="k">出库数量</div><div class="v">${out}</div></div></div>${ui().table(["时间", "单据", "SKU", "数量"], state.ledger.slice(0, 12).map((r) => `<tr><td>${r.time.replace("T", " ").slice(0, 19)}</td><td>${r.docType}</td><td>${r.sku}</td><td class="num">${r.qty}</td></tr>`))}`);
    }
    if (id === "WMS-1302") {
      const byUser = {};
      state.audit.forEach((a) => { byUser[a.user] = (byUser[a.user] || 0) + 1; });
      return head(id, ui().table(["操作人", "作业次数"], Object.keys(byUser).map((name) => `<tr><td>${name}</td><td>${byUser[name]}</td></tr>`)));
    }
    if (id === "WMS-1303") {
      const done = state.asns.filter((a) => a.status === "已完成").length;
      const open = state.b2d.filter((o) => o.status !== "已出库" && o.status !== "已取消").length;
      return head(id, `<div class="grid kpis"><div class="kpi"><div class="k">已完成入库</div><div class="v">${done}/${state.asns.length}</div></div><div class="kpi"><div class="k">未完成 B2D</div><div class="v">${open}</div></div><div class="kpi"><div class="k">待处理异常</div><div class="v">${state.exceptions.filter((e) => e.status === "待处理").length}</div></div></div><p class="note">时效按当前示例单据状态统计。准确率看盘点和复核差异。</p>`);
    }
    if (id === "WMS-1304") {
      return head(id, ui().table(["仓库", "SKU", "批次", "数量", "状态"], state.inventory.map((r) => `<tr><td>${r.wh}</td><td>${r.sku}</td><td>${r.batch}</td><td>${r.qty}</td><td>${r.status}</td></tr>`)));
    }
    const bySupplier = {};
    state.asns.forEach((a) => { bySupplier[a.supplier] = bySupplier[a.supplier] || { docs: 0, ng: 0 }; bySupplier[a.supplier].docs += 1; if (a.iqc && a.iqc.pass === false) bySupplier[a.supplier].ng += 1; });
    state.defects.forEach((d) => { const key = d.batch.split("-")[0]; bySupplier[key] = bySupplier[key] || { docs: 0, ng: 0 }; bySupplier[key].ng += d.qty; });
    return head(id, ui().table(["供应商", "到货单", "不良数量"], Object.keys(bySupplier).map((k) => `<tr><td>${k}</td><td>${bySupplier[k].docs}</td><td>${bySupplier[k].ng}</td></tr>`)));
  }

  function ifacePage(id) {
    const state = ui().state();
    const system = { "WMS-1401": "ERP", "WMS-1402": "PMC", "WMS-1403": "TMS", "WMS-1404": "DPP", "WMS-1405": "ERP" }[id];
    const logs = system ? state.ifaceLogs.filter((r) => r.system === system || id === "WMS-1405") : state.ifaceLogs;
    return head(id, `<div class="note">ERP、OPS、PMC、TMS、DPP 目前没有可调用接口。这里用示例报文记录下发和回写，不连接生产系统。</div>${ui().table(["时间", "系统", "方向", "单据", "状态", "报文"], logs.map((r) => `<tr><td>${r.time.replace("T", " ").slice(0, 19)}</td><td>${r.system}</td><td>${r.direction}</td><td>${r.doc}</td><td>${r.status}</td><td>${r.payload}</td></tr>`))}${id === "WMS-1406" ? ui().table(["时间", "渠道", "标题", "内容"], state.messages.map((m) => `<tr><td>${m.time}</td><td>${m.channel}</td><td>${m.title}</td><td>${m.body}</td></tr>`)) : ""}`);
  }

  const pages = {};
  WMS_FEATURES.forEach((f) => {
    pages["#/f/" + f.id] = () => renderFeature(f.id);
  });

  function renderFeature(id) {
    if (legacy[id]) {
      const page = window.WMS_LEGACY && window.WMS_LEGACY[legacy[id]];
      if (page) return page();
    }
    const state = ui().state();
    const f = feat(id);
    if (id.startsWith("WMS-07")) return labelPage(id);
    if (id.startsWith("WMS-08")) return outboundPage(id);
    if (id === "WMS-0101") return head(id, `<div class="panel"><p>库存按仓库、库区、库位、批次、状态五维记账。签收后进入待检，上架后才可用。</p><p>当前库存行 ${state.inventory.length}，流水 ${state.ledger.length}，操作日志 ${state.audit.length}。</p></div>`);
    if (id === "WMS-0102") return head(id, `${ui().table(["项目", "旧系统", "新系统", "说明"], state.migration.rows.map((r) => `<tr><td>${r.item}</td><td>${r.old}</td><td>${r.next}</td><td>${r.note}</td></tr>`))}<div class="toolbar block-gap">${btn("确认对账", "migrate")}<span class="muted">状态：${state.migration.status}</span></div>`);
    if (id === "WMS-0103") return head(id, `<div class="toolbar list-actions">${["库位码", "箱唛", "CS标", "OEM标", "DPP二维码", "DG标签", "Packing List"].map((t) => `<button type="button" class="btn secondary" data-op="print" data-type="${t}">预览${t}</button>`).join("")}</div><div class="panel" id="printBox">${ui().emptyHtml("还没有打印预览", "选择一种模板生成浏览器打印预览。")}</div>`);
    if (id === "WMS-0104" || id === "WMS-0204") return head(id, `<div class="pda"><div class="pda-screen"><div class="pda-head">PDA 作业<small>${ui().esc(WMS.user(state).name)}</small></div><div class="pda-body"><div class="pda-card">待收货任务：ASN-20261223-01</div><div class="pda-card">待贴标：MOCN-261223-01</div><div class="pda-card">待拣货：B2B-CS0511-01</div><a class="btn" href="#/f/WMS-0504">去收货</a><a class="btn secondary" href="#/f/WMS-0704">去贴码绑定</a></div></div></div>`);
    if (id === "WMS-0105") return head(id, ui().table(["账号", "岗位", "仓库"], state.users.map((u) => `<tr><td>${u.name}</td><td>${u.role}</td><td>${u.wh}</td></tr>`)) + `<p class="note list-note">已取消公用账号。主管可审批调整、盘点和包装方案。收货、拣货、贴标按岗位限制。</p>`);
    if (id === "WMS-0107") return head(id, `<div class="toolbar"><select id="langSel"><option value="zh">中文</option><option value="en">English</option><option value="de">Deutsch</option><option value="pl">Polski</option></select><button type="button" class="btn" data-op="lang">切换界面语言</button></div><div class="panel"><p>当前语言：${state.lang}。顶栏和分组名称会随语言切换。单据时间按仓库时区显示，后台仍按统一时间保存。</p><p>${ui().esc(state.warehouses.find((w) => w.code === state.currentWh).name)} 时区：${ui().esc(state.warehouses.find((w) => w.code === state.currentWh).tz)}</p><p class="muted">Warehouse console · Lagerkonsole · Konsola magazynu</p></div>`);
    if (id === "WMS-0202") {
      const rows = state.warehouses.map((w) => { const s = WMS.stockSummary(state, w.code); return `<tr><td>${w.name}</td><td>${s.onHand}</td><td>${s.available}</td><td>${s.locked}</td><td>${s.transit}</td><td>${s.defective}</td></tr>`; });
      return head(id, ui().table(["仓库", "在库", "可用", "锁定", "在途", "不良"], rows));
    }
    if (id === "WMS-0203") {
      const alerts = [];
      state.products.forEach((p) => { const dg = WMS_OPS.dgCheck(state, p.sku); if (!dg.ok) alerts.push(["DG", p.sku, dg.note]); if (!p.scheme) alerts.push(["包装", p.sku, "缺少已审核方案"]); });
      state.safety.forEach((s) => { const avail = WMS.stockSummary(state, s.wh).available; if (avail < s.min) alerts.push(["安全库存", s.wh, s.sku + " 可用 " + avail]); });
      return head(id, ui().table(["类型", "对象", "说明"], alerts.map((a) => `<tr><td>${a[0]}</td><td>${a[1]}</td><td>${a[2]}</td></tr>`)));
    }
    if (id === "WMS-0305") return head(id, `<div class="form-grid panel"><label><span class="lbl">SKU<span class="req">*</span></span><input id="mSku" value="CS-EFT822SL" /></label><label><span class="lbl">长 mm<span class="req">*</span></span><input id="mL" value="66" /></label><label><span class="lbl">宽 mm<span class="req">*</span></span><input id="mW" value="37" /></label><label><span class="lbl">高 mm<span class="req">*</span></span><input id="mH" value="19" /></label><label><span class="lbl">净重 g<span class="req">*</span></span><input id="mG" value="172" /></label></div><div class="toolbar block-gap">${btn("保存测量", "measure")}</div><p class="muted">清单写明差异大于 5% 时预警。这里按清单的 5%。</p>${ui().table(["SKU", "长", "宽", "高", "重量", "超差"], state.measurements.map((m) => `<tr><td>${m.sku}</td><td class="num">${m.l}</td><td class="num">${m.w}</td><td class="num">${m.h}</td><td class="num">${m.netG}</td><td>${m.over ? "是" : "否"}</td></tr>`))}`);
    if (id === "WMS-0307") return head(id, ui().table(["组合品", "名称", "子件"], state.combos.map((c) => `<tr><td>${c.id}</td><td>${c.name}</td><td>${c.lines.map((l) => l.sku + "×" + l.qty).join("，")}</td></tr>`)));
    if (id === "WMS-0310") return head(id, ui().table(["设备", "类型", "规格", "仓库", "打印机"], state.devices.filter((d) => d.kind === "PDA" || /PDA/.test(d.kind || "")).map((d) => `<tr><td>${d.code}</td><td>${d.kind}</td><td>${d.spec}</td><td>${d.wh}</td><td>${d.printer || "—"}</td></tr>`)));
    if (id === "WMS-0404") return head(id, `<div class="toolbar"><input id="impScheme" value="CS-EFT822SL,PB-DOOR,6,CT-A,4" /><button type="button" class="btn" data-op="importScheme">导入并提交审核</button></div><p class="muted">格式：SKU,产品盒,小盒装数,外箱,外箱装数。导入后为待审核。</p>`);
    if (id === "WMS-0406") return head(id, `<textarea id="mixText" class="full" rows="4">CS-18650-3000,20\nCS-21700-5000,6</textarea><div class="toolbar block-gap">${btn("计算混装", "mix")}</div><div id="mixResult"></div>`);
    if (id === "WMS-0407" || id === "WMS-0609") return head(id, `${ui().table(["编码", "仓库", "库存", "安全库存"], state.materialStock.map((r) => `<tr><td>${r.code}</td><td>${r.wh}</td><td class="num">${r.qty}</td><td class="num">${r.safety}</td></tr>`))}<div class="toolbar block-gap"><input id="issueCode" value="SB-50" /><input id="issueQty" value="2" /><button type="button" class="btn" data-op="issue">领用</button></div>`);
    if (id === "WMS-0408") {
      const covered = state.products.filter((p) => p.scheme).length;
      return head(id, `<div class="grid kpis"><div class="kpi"><div class="k">已配置方案</div><div class="v">${covered}/${state.products.length}</div></div><div class="kpi"><div class="k">未配置</div><div class="v">${state.products.filter((p) => !p.scheme).map((p) => p.sku).join("、") || "无"}</div></div></div>`);
    }
    if (id === "WMS-0507") return head(id, ui().table(["退货单", "客户", "SKU", "数量", "DPP", "状态", "操作"], state.returns.map((r) => `<tr><td>${r.id}</td><td>${r.customer}</td><td>${r.sku}</td><td class="num">${r.qty}</td><td>${r.dpp}</td><td>${r.status}${r.result ? " / " + r.result : ""}</td><td class="ops">${r.status === "待签收" ? opBtn("良品上架", "retOk", `data-id="${r.id}"`) + opBtn("不良", "retNg", `data-id="${r.id}"`, true) : ""}</td></tr>`)));
    if (id === "WMS-0508") return head(id, `<div class="toolbar"><input id="othSku" value="CS-18650-3000" /><input id="othQty" value="3" /><input id="othReason" value="生产退料" /><button type="button" class="btn" data-op="otherIn">其他入库</button></div>${ui().table(["SKU", "数量", "原因", "操作人"], state.otherIns.map((r) => `<tr><td>${r.sku}</td><td class="num">${r.qty}</td><td>${r.reason}</td><td>${r.user}</td></tr>`))}`);
    if (id === "WMS-0602") return head(id, ui().table(["箱号", "仓库", "库位", "SKU", "数量", "状态", "操作"], state.cartons.map((c) => `<tr><td>${c.id}</td><td>${c.wh}</td><td>${c.cell}</td><td>${c.sku}</td><td class="num">${c.qty}</td><td>${c.status}</td><td class="ops">${c.status === "在库" ? opBtn("拆箱", "unpack", `data-id="${c.id}"`) : ""}</td></tr>`)));
    if (id === "WMS-0604") return head(id, `<div class="form-grid panel"><label><span class="lbl">SKU<span class="req">*</span></span><input id="mvSku" value="CS-18650-3000" /></label><label><span class="lbl">源库位<span class="req">*</span></span><input id="mvFrom" value="WH755-01-A1" /></label><label><span class="lbl">目标库位<span class="req">*</span></span><input id="mvTo" value="WH755-160-F2" /></label><label><span class="lbl">数量<span class="req">*</span></span><input id="mvQty" value="10" /></label></div><div class="toolbar block-gap">${btn("确认移库", "move")}</div>`);
    if (id === "WMS-0605") return head(id, `<div class="toolbar"><input id="fzSku" value="CS-21700-5000" /><input id="fzBatch" value="DF-20261118-004" /><button type="button" class="btn" data-op="freeze">冻结</button><button type="button" class="btn secondary" data-op="unfreeze">解冻</button></div><p class="note">冻结后的库存不能再被出库扣减，因为出库只扣可用库存。</p>`);
    if (id === "WMS-0606") return head(id, `<div class="toolbar list-actions">${btn("创建", "count")}</div>${state.counts.length ? state.counts.map((c) => `<div class="panel section"><h2>${c.id} · ${c.kind} · ${c.status}</h2><p class="muted">盲盘不显示系统数。按下列库位顺序填写实盘数量，每行一个数字。</p><p>${c.lines.map((l) => l.cell + " " + l.sku).join("<br>")}</p>${c.status === "待盲盘" ? `<textarea id="cntText" class="full" rows="4"></textarea><div class="btn-row"><button type="button" class="btn" data-op="countSubmit" data-id="${c.id}">提交盲盘</button></div>` : ""}${c.status === "待复盘审批" ? `<div class="btn-row">${btn("主管审批差异", "countOk", `data-id="${c.id}"`)}</div>` : ""}${c.status !== "待盲盘" ? ui().table(["库位", "SKU", "系统", "实盘"], c.lines.map((l) => `<tr><td>${l.cell}</td><td>${l.sku}</td><td class="num">${l.system}</td><td class="num">${l.counted}</td></tr>`)) : ""}</div>`).join("") : ui().emptyHtml("还没有盘点单", "点击创建后开始盲盘。")}`);
    if (id === "WMS-0607") return head(id, ui().table(["仓库", "SKU", "安全库存", "当前可用"], state.safety.map((s) => `<tr><td>${s.wh}</td><td>${s.sku}</td><td class="num">${s.min}</td><td class="num">${WMS.stockSummary(state, s.wh).available}</td></tr>`)));
    if (id.startsWith("WMS-09")) return transferPage(id);
    if (id === "WMS-1001") return head(id, ui().table(["异常", "类型", "对象", "说明", "状态", "操作"], state.exceptions.map((e) => `<tr><td>${e.id}</td><td>${e.type}</td><td>${e.ref}</td><td>${e.note}</td><td>${e.status}</td><td class="ops">${e.status === "待处理" ? opBtn("关闭", "exClose", `data-id="${e.id}"`) : ""}</td></tr>`)));
    if (id === "WMS-1002") return head(id, ui().table(["截单", "订单", "状态", "结果", "操作"], state.cancels.map((c) => `<tr><td>${c.id}</td><td>${c.order}</td><td>${c.status}</td><td>${c.result || "—"}</td><td class="ops">${c.status === "待判定" ? opBtn("按进度判定", "cancel", `data-id="${c.id}"`) : ""}</td></tr>`)));
    if (id === "WMS-1003") return head(id, ui().table(["单号", "SKU", "批次", "数量", "类型", "状态", "操作"], state.defects.map((d) => `<tr><td>${d.id}</td><td>${d.sku}</td><td>${d.batch}</td><td class="num">${d.qty}</td><td>${d.type}</td><td>${d.status}</td><td class="ops">${opBtn("退供应商", "defect", `data-id="${d.id}" data-act="退供应商"`)}${ui().dangerAction("报废", "scrap:" + d.id, `data-op="defect" data-id="${d.id}" data-act="报废"`)}</td></tr>`)));
    if (id === "WMS-1004") return head(id, ui().table(["退货单", "SKU", "数量", "状态", "操作"], state.supplierReturns.map((d) => `<tr><td>${d.id}</td><td>${d.sku}</td><td class="num">${d.qty}</td><td>${d.status}</td><td class="ops">${d.status === "待出库" ? opBtn("退货出库", "vrShip", `data-id="${d.id}"`) : ""}</td></tr>`)) + (state.supplierReturns.length ? "" : `<div class="panel">${ui().emptyHtml("还没有供应商退货单", "先在不良品管理里选择退供应商。")}</div>`));
    if (id === "WMS-1005") return head(id, `<div class="toolbar"><input id="traceCode" value="CS18650-000101" /><button type="button" class="btn" data-op="trace">追溯</button></div><div id="traceResult" class="panel">${ui().emptyHtml("输入 DPP 码", "追溯会显示绑定、仓库和出库单。")}</div>`);
    if (id === "WMS-1006") return head(id, `<div class="toolbar"><input id="evOrder" value="B2D-3973453" /><button type="button" class="btn" data-op="evidence">登记打包留证</button></div>${ui().table(["出库单", "时间", "操作人"], state.evidence.map((e) => `<tr><td>${e.order}</td><td>${e.time}</td><td>${e.user}</td></tr>`))}<p class="muted">原型只登记留证记录，不调用摄像头。</p>`);
    if (id === "WMS-1101") return head(id, ui().table(["SKU", "校验结果"], state.products.map((p) => { const r = WMS_OPS.dgCheck(state, p.sku); return `<tr><td>${p.sku}</td><td>${r.ok ? "通过" : "拦截"} · ${r.note}</td></tr>`; })));
    if (id === "WMS-1102") return head(id, `<div class="toolbar list-actions">${btn("预览 DG 标签", "print", `data-type="DG标签"`)}</div><div class="panel" id="printBox">${ui().emptyHtml("还没有 DG 标签预览", "点击预览后生成标签和文件包清单。")}</div>${ui().table(["SKU", "UN", "Section", "标签", "文件包"], state.dg.map((d) => `<tr><td>${d.sku}</td><td>${d.un || "—"}</td><td>${d.section || "—"}</td><td>${d.label}</td><td>${d.un ? "MSDS / UN38.3 摘要" : "无"}</td></tr>`))}`);
    if (id === "WMS-1103") return head(id, `<div class="panel"><p>破损、漏液、起鼓电池进入危险品隔离区。IQC 整批不良会把库存记到不良状态。</p><p>当前不良数量：${WMS.stockSummary(state, state.currentWh).defective}</p><p>隔离库位：${state.currentWh}-DG-01。示例限额：同一库位不超过 200 块。</p></div>`);
    if (id === "WMS-1201" || id === "WMS-1202" || id === "WMS-1203" || id === "WMS-1204" || id === "WMS-1205") return head(id, `<div class="panel"><p>DPP 页面未能加载，请刷新后重试。</p></div>`);
    if (id.startsWith("WMS-13")) return reportPage(id);
    if (id.startsWith("WMS-14")) return ifacePage(id);
    return head(id, `<div class="panel"><p>${ui().esc(f.desc)}</p><p class="muted">关键字段：${ui().esc(f.fields)}</p><p class="muted">流程：${ui().esc(f.flow)}</p></div>`);
  }

  window.WMS_PAGES = pages;
  window.WMS_BIND = function bind(ctx) {
    const run = ctx.run;
    document.querySelectorAll("[data-op]").forEach((el) => {
      el.onclick = () => {
        const op = el.dataset.op;
        const id = el.dataset.id;
        const state = ctx.state();
        if (op === "labelAccept") run(() => WMS_OPS.acceptLabel(state, id), "工单已接收");
        if (op === "labelPick") run(() => WMS_OPS.labelPick(state, id), "已领料");
        if (op === "labelPrint") run(() => WMS_OPS.labelPrint(state, id), "标签预览已生成");
        if (op === "labelBind") run(() => WMS_OPS.labelBind(state, val("bindOrder").trim(), val("bindCode").trim()), "已绑定");
        if (op === "labelBindAll") run(() => WMS_OPS.labelBindAll(state, id || val("bindOrder").trim()), "已绑定本工单全部已打印码");
        if (op === "labelFinish") run(() => WMS_OPS.labelFinish(state, id), "已装箱入库");
        if (op === "b2b") run(() => WMS_OPS.b2bAdvance(state, id, val("shipCode")), "B2B 状态已更新");
        if (op === "b2d") run(() => WMS_OPS.b2dAdvance(state, id, val("shipCode"), val("shipWeight")), "B2D 状态已更新");
        if (op === "wave") run(() => WMS_OPS.makeWave(state), "波次已生成");
        if (op === "sow") run(() => WMS_OPS.sowWave(state), "已播种到格口");
        if (op === "split") run(() => WMS_OPS.splitParcel(state, id), "已拆成两个包裹");
        if (op === "fba") run(() => WMS_OPS.fbaAdvance(state, id), "FBA 状态已更新");
        if (op === "trCreate") run(() => WMS_OPS.createTransfer(state, val("trTo").trim(), val("trSku").trim(), val("trQty")), "调拨计划已创建");
        if (op === "trDiff") run(() => WMS_OPS.recordTransferDiff(state, id, val("trRecv")), "调拨差异已登记");
        if (op === "transfer") run(() => {
          const doc = state.transfers.find((t) => t.id === id);
          WMS_OPS.transferAdvance(state, id, val("trCarton").trim() || (doc.cartons || [])[0]);
        }, "调拨状态已更新");
        if (op === "migrate") run(() => WMS_OPS.reconcileMigration(state), "对账完成");
        if (op === "measure") run(() => WMS_OPS.measure(state, val("mSku"), val("mL"), val("mW"), val("mH"), val("mG")), "测量已保存");
        if (op === "importScheme") run(() => WMS_OPS.importSchemeLine(state, val("impScheme")), "方案已导入，等待审核");
        if (op === "issue") run(() => WMS_OPS.issueMaterial(state, val("issueCode"), Number(val("issueQty"))), "已领用");
        if (op === "move") run(() => WMS_OPS.moveStock(state, val("mvSku"), val("mvFrom"), val("mvTo"), Number(val("mvQty"))), "移库完成");
        if (op === "freeze") run(() => WMS_OPS.freeze(state, val("fzSku"), val("fzBatch"), true), "已冻结");
        if (op === "unfreeze") run(() => WMS_OPS.freeze(state, val("fzSku"), val("fzBatch"), false), "已解冻");
        if (op === "count") run(() => WMS_OPS.createCount(state, "全盘"), "盘点单已创建");
        if (op === "countSubmit") run(() => WMS_OPS.submitCount(state, id, val("cntText")), "盲盘已提交");
        if (op === "countOk") run(() => WMS_OPS.approveCount(state, id), "盘点差异已入账");
        if (op === "unpack") run(() => WMS_OPS.unpack(state, id), "已拆箱");
        if (op === "retOk") run(() => WMS_OPS.receiveReturn(state, id, "良品"), "退货已上架");
        if (op === "retNg") run(() => WMS_OPS.receiveReturn(state, id, "不良"), "退货已入不良");
        if (op === "otherIn") run(() => WMS_OPS.otherInbound(state, val("othSku"), val("othQty"), val("othReason")), "其他入库已完成");
        if (op === "defect") run(() => WMS_OPS.handleDefect(state, id, el.dataset.act), "不良品已处理");
        if (op === "vrShip") run(() => WMS_OPS.shipSupplierReturn(state, id), "供应商退货已出库");
        if (op === "exClose") run(() => WMS_OPS.resolveException(state, id), "异常已关闭");
        if (op === "cancel") run(() => WMS_OPS.judgeCancel(state, id), "截单已判定");
        if (op === "replenish") run(() => WMS_OPS.replenish(state, val("rpSku"), val("rpQty")), "补码已绑定");
        if (op === "lang") { state.lang = val("langSel"); ctx.save(); }
        if (op === "mix") {
          try {
            const result = WMS_OPS.mixedPack(state, val("mixText"));
            document.getElementById("mixResult").innerHTML = `<div class="panel section">建议外箱 ${result.cartons} 个，估算重量 ${result.weight} g。${result.note}</div>`;
          } catch (err) { ctx.fail(err.message); }
        }
        if (op === "trace") {
          const code = val("traceCode").trim();
          const hit = state.dppCodes.find((c) => c.code === code);
          document.getElementById("traceResult").textContent = hit ? `${hit.code} · ${hit.sku} · 批次 ${hit.batch} · ${hit.wh} · ${hit.status} · ${hit.order || "未出库"}` : "没有这枚码";
        }
        if (op === "print") {
          document.getElementById("printBox").innerHTML = `<h2>${el.dataset.type}</h2><p>示例预览，不连接打印机。</p><button type="button" class="btn" onclick="window.print()">打印预览</button>`;
        }
        if (op === "evidence") {
          state.evidence.unshift({ order: val("evOrder"), time: new Date().toISOString(), user: WMS.user(state).name });
          ctx.save();
        }
      };
    });
  };
})();
