(function () {
  const KEY = "ops-replica-v1";

  function clone(v) { return JSON.parse(JSON.stringify(v)); }
  function nowText() {
    const d = new Date();
    const p = (n) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
  }
  function today() { return nowText().slice(0, 10); }

  function seed() {
    return {
      seq: { transfer: 1960, fee: 95, invoice: 9662, returnNo: 8, ship: 980 },
      b2bOrders: [
        {
          id: "CS0988/2001/0431", region: "HK", tab: "待处理", customer: "2001", qty: 40, shipped: 0, shippable: 0,
          status: "处理中", amount: "91.33 USD", payFee: "91.33 USD", packWh: "WH852", submitTime: "2026-12-25 10:35", paid: "否",
          billNo: "", customerType: "Normal", tradeMode: "C & F", salesman: "cs0988", country: "USA",
          company: "Wah Kee Crane Repair", customerPo: "", shipWh: "WH852", payMethod: "Paypal", freightPay: "Collect",
          freight: "5.00 USD", express: "Forwarder", shipMode: "By Land", expressAc: "N/A", vat: "0.00",
          settleAmount: "91.33 USD", paymentFee: "3.93 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "2.00", grossWeight: "1.78", productAmount: "80.00", totalAmount: "91.33",
          packNote: "按客户包装要求装箱，外箱贴 CS 标。", address: "USA / Wah Kee Crane Repair", remark: "",
          lines: [
            { sku: "CS-BA0005SL", category: "Media Player", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 20, stock: 38, shippable: 0, shipped: 0, shortage: 20, unitWeight: "41.00", totalWeight: "0.82" },
            { sku: "CS-NK5CHL", category: "Mobile, SmartPhone", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 20, stock: 92, shippable: 0, shipped: 0, shortage: 0, unitWeight: "48.00", totalWeight: "0.96" }
          ]
        },
        {
          id: "CS0988/2001/0430", region: "HK", tab: "待处理", customer: "2001", qty: 15, shipped: 0, shippable: 0,
          status: "处理中", amount: "35.00 USD", payFee: "35.00 USD", packWh: "WH852", submitTime: "2026-12-25 08:41", paid: "否",
          billNo: "", customerType: "Normal", tradeMode: "C & F", salesman: "cs0988", country: "USA",
          company: "Wah Kee Crane Repair", customerPo: "", shipWh: "WH852", payMethod: "Paypal", freightPay: "Collect",
          freight: "5.00 USD", express: "Forwarder", shipMode: "By Land", expressAc: "N/A", vat: "0.00",
          settleAmount: "35.00 USD", paymentFee: "1.50 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "0.80", grossWeight: "0.72", productAmount: "30.00", totalAmount: "35.00",
          packNote: "", address: "USA / Wah Kee Crane Repair", remark: "",
          lines: [
            { sku: "CS-NK5CHL", category: "Mobile, SmartPhone", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 15, stock: 92, shippable: 0, shipped: 0, shortage: 0, unitWeight: "48.00", totalWeight: "0.72" }
          ]
        },
        {
          id: "CS0988/4189/0581", region: "HK", tab: "待处理", customer: "4189", qty: 130, shipped: 0, shippable: 0,
          status: "WH755处理", amount: "545.00 USD", payFee: "545.00 USD", packWh: "WH852", submitTime: "2026-12-24 16:06", paid: "否",
          billNo: "", customerType: "Normal", tradeMode: "FOB", salesman: "cs0988", country: "Germany",
          company: "姚罐罐公司公司", customerPo: "", shipWh: "WH755", payMethod: "T/T", freightPay: "Prepaid",
          freight: "0.00 USD", express: "Forwarder", shipMode: "Sea", expressAc: "123321", vat: "0.00",
          settleAmount: "545.00 USD", paymentFee: "0.00 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "12.00", grossWeight: "11.20", productAmount: "545.00", totalAmount: "545.00",
          packNote: "海运整箱。", address: "2345423423", remark: "",
          lines: [
            { sku: "CS-AMS349MD", category: "Battery", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 130, stock: 20, shippable: 0, shipped: 0, shortage: 110, unitWeight: "86.00", totalWeight: "11.18" }
          ]
        },
        {
          id: "CS0988/4189/0580", region: "HK", tab: "待处理", customer: "4189", qty: 130, shipped: 0, shippable: 0,
          status: "WH755处理", amount: "545.00 USD", payFee: "545.00 USD", packWh: "WH852", submitTime: "2026-12-24 11:25", paid: "否",
          billNo: "", customerType: "Normal", tradeMode: "FOB", salesman: "cs0988", country: "Germany",
          company: "姚罐罐公司公司", customerPo: "", shipWh: "WH755", payMethod: "T/T", freightPay: "Prepaid",
          freight: "0.00 USD", express: "Forwarder", shipMode: "Sea", expressAc: "123321", vat: "0.00",
          settleAmount: "545.00 USD", paymentFee: "0.00 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "12.00", grossWeight: "11.20", productAmount: "545.00", totalAmount: "545.00",
          packNote: "", address: "2345423423", remark: "",
          lines: [
            { sku: "CS-AMS349MD", category: "Battery", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 130, stock: 20, shippable: 0, shipped: 0, shortage: 110, unitWeight: "86.00", totalWeight: "11.18" }
          ]
        },
        {
          id: "CS0988/4189/0579", region: "HK", tab: "待处理", customer: "4189", qty: 130, shipped: 23, shippable: 0,
          status: "处理中", amount: "545.00 USD", payFee: "545.00 USD", packWh: "WH852", submitTime: "2026-12-24 10:19", paid: "是",
          billNo: "", customerType: "Normal", tradeMode: "FOB", salesman: "cs0988", country: "Germany",
          company: "姚罐罐公司公司", customerPo: "", shipWh: "WH852", payMethod: "T/T", freightPay: "Prepaid",
          freight: "0.00 USD", express: "Forwarder", shipMode: "Sea", expressAc: "123321", vat: "0.00",
          settleAmount: "545.00 USD", paymentFee: "0.00 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "12.00", grossWeight: "11.20", productAmount: "545.00", totalAmount: "545.00",
          packNote: "", address: "2345423423", remark: "",
          lines: [
            { sku: "CS-AMS349MD", category: "Battery", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 130, stock: 40, shippable: 0, shipped: 23, shortage: 107, unitWeight: "86.00", totalWeight: "11.18" }
          ]
        },
        {
          id: "CS0988/4284/0001", region: "HK", tab: "待处理", customer: "4284", qty: 91, shipped: 21, shippable: 0,
          status: "处理中", amount: "409.50 USD", payFee: "409.50 USD", packWh: "WH852", submitTime: "2026-12-23 16:03", paid: "是",
          billNo: "", customerType: "Normal", tradeMode: "C & F", salesman: "cs0988", country: "USA",
          company: "Demo Co", customerPo: "", shipWh: "WH852", payMethod: "Paypal", freightPay: "Collect",
          freight: "9.50 USD", express: "Forwarder", shipMode: "By Land", expressAc: "N/A", vat: "0.00",
          settleAmount: "409.50 USD", paymentFee: "12.00 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "4.20", grossWeight: "3.90", productAmount: "400.00", totalAmount: "409.50",
          packNote: "", address: "USA", remark: "",
          lines: [
            { sku: "CS-BA0005SL", category: "Media Player", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 91, stock: 38, shippable: 0, shipped: 21, shortage: 70, unitWeight: "41.00", totalWeight: "3.73" }
          ]
        },
        {
          id: "CS0988/4189/0566", region: "HK", tab: "已处理", customer: "4189", qty: 9, shipped: 1, shippable: 0,
          status: "已处理", amount: "34.50 USD", payFee: "34.50 USD", packWh: "WH852", submitTime: "2026-12-22 09:10", paid: "是",
          billNo: "", customerType: "Normal", tradeMode: "FOB", salesman: "cs0988", country: "Germany",
          company: "姚罐罐公司公司", customerPo: "", shipWh: "WH852", payMethod: "T/T", freightPay: "Prepaid",
          freight: "0.00 USD", express: "Forwarder", shipMode: "Sea", expressAc: "123321", vat: "0.00",
          settleAmount: "34.50 USD", paymentFee: "0.00 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "0.50", grossWeight: "0.43", productAmount: "34.50", totalAmount: "34.50",
          packNote: "", address: "2345423423", remark: "",
          lines: [
            { sku: "CS-AMS349MD", category: "Battery", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 9, stock: 20, shippable: 0, shipped: 1, shortage: 8, unitWeight: "86.00", totalWeight: "0.77" }
          ]
        },
        {
          id: "CS0001/1001/0001", region: "US", tab: "待处理", customer: "1001", qty: 12, shipped: 0, shippable: 12,
          status: "处理中", amount: "48.00 USD", payFee: "48.00 USD", packWh: "WH001", submitTime: "2026-12-20 11:00", paid: "是",
          billNo: "", customerType: "Normal", tradeMode: "C & F", salesman: "cs0001", country: "USA",
          company: "US Demo", customerPo: "", shipWh: "WH001", payMethod: "Paypal", freightPay: "Prepaid",
          freight: "8.00 USD", express: "UPS", shipMode: "Air", expressAc: "N/A", vat: "0.00",
          settleAmount: "48.00 USD", paymentFee: "2.00 USD", bankFee: "0.00 USD", extraFee: "0.00 USD",
          coupon: "0.00 USD", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "0.60", grossWeight: "0.55", productAmount: "40.00", totalAmount: "48.00",
          packNote: "", address: "USA", remark: "",
          lines: [
            { sku: "CS-RBS951BL", category: "Battery", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 12, stock: 40, shippable: 12, shipped: 0, shortage: 0, unitWeight: "45.00", totalWeight: "0.54" }
          ]
        },
        {
          id: "CS0002/2002/0001", region: "DE", tab: "待处理", customer: "2002", qty: 8, shipped: 0, shippable: 8,
          status: "处理中", amount: "32.00 EUR", payFee: "32.00 EUR", packWh: "WH049", submitTime: "2026-12-19 15:20", paid: "否",
          billNo: "", customerType: "Normal", tradeMode: "C & F", salesman: "cs0002", country: "Germany",
          company: "DE Demo", customerPo: "", shipWh: "WH049", payMethod: "T/T", freightPay: "Prepaid",
          freight: "4.00 EUR", express: "DHL -DE", shipMode: "Air", expressAc: "N/A", vat: "0.00",
          settleAmount: "32.00 EUR", paymentFee: "0.00 EUR", bankFee: "0.00 EUR", extraFee: "0.00 EUR",
          coupon: "0.00 EUR", couponNo: "", discount: "0.00", discountNo: "", returnVoucher: "",
          volumeWeight: "0.40", grossWeight: "0.36", productAmount: "28.00", totalAmount: "32.00",
          packNote: "", address: "Germany", remark: "",
          lines: [
            { sku: "CS-DLM606VX", category: "Battery", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 8, stock: 20, shippable: 8, shipped: 0, shortage: 0, unitWeight: "45.00", totalWeight: "0.36" }
          ]
        }
      ],
      transfers: [
        { id: "DH261201960", region: "HK", so: "CS0511/SZ001/0257", kinds: 1, qty: 10, shipMode: "Sea", creator: "IT.DEPARTMENT", createdAt: "2026-12-01 13:41", remark: "", status: "待财务确认 待生产 待签收 待入库", inboundDate: "", files: 70, fromWh: "WH852", reason: "", lines: [{ so: "", sku: "CS-RX3000SL", category: "", orderQty: 10, maxSafe: 0, stock: 92, qty: 10, remark: "" }] },
        { id: "DH261201959", region: "HK", so: "CS0511/SZ001/0256", kinds: 3, qty: 5, shipMode: "Air", creator: "IT.DEPARTMENT", createdAt: "2026-12-01 10:59", remark: "21421412", status: "待财务确认 待生产 待签收 待入库", inboundDate: "", files: 70, fromWh: "WH852", reason: "21421412", lines: [{ so: "CS0511/SZ001/0256", sku: "CS-BA0005SL", category: "Media Player", orderQty: 5, maxSafe: 0, stock: 38, qty: 2, remark: "" }, { so: "CS0511/SZ001/0256", sku: "CS-NK5CHL", category: "Mobile, SmartPhone", orderQty: 5, maxSafe: 0, stock: 92, qty: 2, remark: "" }, { so: "CS0511/SZ001/0256", sku: "CS-RX3000SL", category: "", orderQty: 5, maxSafe: 0, stock: 92, qty: 1, remark: "" }] },
        { id: "DH261201958", region: "HK", so: "CS0511/SZ001/0255", kinds: 3, qty: 4, shipMode: "By Land", creator: "IT.DEPARTMENT", createdAt: "2026-12-01 10:38", remark: "1312412", status: "待财务确认 待生产 待签收 待入库", inboundDate: "", files: 70, fromWh: "WH755", reason: "1312412", lines: [{ so: "CS0511/SZ001/0255", sku: "CS-BA0005SL", category: "Media Player", orderQty: 4, maxSafe: 0, stock: 38, qty: 4, remark: "" }] },
        { id: "DH261201957", region: "HK", so: "CS0511/SZ001/0254", kinds: 3, qty: 13, shipMode: "Sea", creator: "IT.DEPARTMENT", createdAt: "2026-12-01 10:30", remark: "", status: "待财务确认 待生产 待签收 待入库", inboundDate: "", files: 70, fromWh: "WH852", reason: "", lines: [{ so: "CS0511/SZ001/0254", sku: "CS-NK5CHL", category: "Mobile, SmartPhone", orderQty: 13, maxSafe: 0, stock: 92, qty: 13, remark: "" }] },
        { id: "DH261201956", region: "HK", so: "CS0511/SZ001/0253", kinds: 1, qty: 2, shipMode: "", creator: "IT.DEPARTMENT", createdAt: "2026-12-01 10:29", remark: "test", status: "待财务确认 待生产 待签收 待入库", inboundDate: "", files: 70, fromWh: "WH852", reason: "test", lines: [{ so: "CS0511/SZ001/0253", sku: "CS-RX3000SL", category: "", orderQty: 2, maxSafe: 0, stock: 92, qty: 2, remark: "test" }] }
      ],
      localShips: [
        { id: "DH261225980", region: "HK", tab: "待发货", so: "CS0139/3752/0054", customer: "3752", qty: 5, fromWh: "WH852", packWh: "WH852", freightPay: "", shipMode: "", express: "", tracking: "", confirmed: "否", shipTime: "", paid: "否", photos: 0, address: "2, building 32, Electrodnaya street, 105120 Moskva 120 , Moskva , Russia", company: "TIS Company, LLC", receiver: "Olga Roslyakova", phone: "9166068068", email: "roslyakova@act-print.ru", createdAt: "2026-10-07 09:55", expressAc: "", driver: "", vehicle: "", shipAmount: "", productAmount: "", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-WRS300PW", customerSku: "", barcode: "", customerNote: "BO#1858/0018", loc: "", pack: "", label: "", qty: 4 }, { sku: "CS-MVS500VX", customerSku: "", barcode: "", customerNote: "BO#4259/0005", loc: "", pack: "", label: "", qty: 1 }] },
        { id: "DH261130953", region: "HK", tab: "待发货", so: "CS0167/2001/0407", customer: "2001", qty: 1, fromWh: "WH852_P", packWh: "WH852", freightPay: "Collect", shipMode: "By Land", express: "Forwarder", tracking: "", confirmed: "否", shipTime: "", paid: "否", photos: 0, address: "USA", company: "Wah Kee Crane Repair", receiver: "", phone: "", email: "", createdAt: "2026-11-30 10:00", expressAc: "", driver: "", vehicle: "", shipAmount: "", productAmount: "", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-NK5CHL", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 1 }] },
        { id: "DH261125951", region: "HK", tab: "待发货", so: "CS0988/4189/0559", customer: "4189", qty: 16, fromWh: "WH049", packWh: "WH049", freightPay: "Prepaid", shipMode: "Air", express: "Self Pick Up", tracking: "", confirmed: "否", shipTime: "", paid: "否", photos: 0, address: "Germany", company: "姚罐罐公司公司", receiver: "", phone: "", email: "", createdAt: "2026-11-25 10:00", expressAc: "", driver: "", vehicle: "", shipAmount: "", productAmount: "", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 16 }] },
        { id: "DH261102944", region: "HK", tab: "待发货", so: "CS0988/4189/0535", customer: "4189", qty: 16, fromWh: "WH852", packWh: "WH852", freightPay: "", shipMode: "", express: "", tracking: "", confirmed: "否", shipTime: "", paid: "否", photos: 0, address: "Germany", company: "姚罐罐公司公司", receiver: "", phone: "", email: "", createdAt: "2026-11-02 10:00", expressAc: "", driver: "", vehicle: "", shipAmount: "", productAmount: "", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 16 }] },
        { id: "DH261102943", region: "HK", tab: "已发货", so: "CS0988/4189/0534", customer: "4189", qty: 66, fromWh: "WH852", packWh: "WH852", freightPay: "Prepaid", shipMode: "Sea", express: "Forwarder", tracking: "SEA123", confirmed: "是", shipTime: "2026-11-03 09:00", paid: "是", photos: 1, address: "Germany", company: "姚罐罐公司公司", receiver: "", phone: "", email: "", createdAt: "2026-11-02 09:00", expressAc: "", driver: "", vehicle: "", shipAmount: "200.00", productAmount: "200.00", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 66 }] }
      ],
      forwardShips: [
        { id: "DNCN4189261225100", so: "CS0988/4189/0584", customer: "4189", fromWh: "WH755", packWh: "WH755", qty: 10, shipMode: "Sea", express: "Forwarder", tracking: "", photos: 2, status: "待转发HK", shipTime: "", freightPay: "Prepaid", paid: "否", confirmed: "否", flow: "CN HK Cus", address: "2345423423", company: "姚罐罐公司公司", receiver: "fdgh gfgh", phone: "2343243434", email: "67777777@6850.com", createdAt: "2026-12-25 13:49:01", expressAc: "123321", shipAmount: "95.00", productAmount: "95.00", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 10 }] },
        { id: "DNCN418926122499", so: "CS0988/4189/0581", customer: "4189", fromWh: "WH852", packWh: "WH852", qty: 10, shipMode: "Sea", express: "Forwarder", tracking: "CS0988/4189/0581", photos: 2, status: "HK完结", shipTime: "", freightPay: "Prepaid", paid: "否", confirmed: "否", flow: "CN HK Cus", address: "2345423423", company: "姚罐罐公司公司", receiver: "fdgh gfgh", phone: "2343243434", email: "67777777@6850.com", createdAt: "2026-12-24 13:49:01", expressAc: "123321", shipAmount: "95.00", productAmount: "95.00", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 10 }] },
        { id: "DNCN418926122498", so: "CS0988/4189/0580", customer: "4189", fromWh: "WH852", packWh: "WH852", qty: 20, shipMode: "Sea", express: "Forwarder", tracking: "CS0988/4189/0580", photos: 2, status: "HK完结", shipTime: "", freightPay: "Prepaid", paid: "否", confirmed: "否", flow: "CN HK Cus", address: "2345423423", company: "姚罐罐公司公司", receiver: "fdgh gfgh", phone: "2343243434", email: "67777777@6850.com", createdAt: "2026-12-24 12:00:00", expressAc: "123321", shipAmount: "190.00", productAmount: "190.00", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 20 }] },
        { id: "DNCN418926122497", so: "CS0988/4189/0577", customer: "4189", fromWh: "WH755", packWh: "WH755", qty: 60, shipMode: "Sea", express: "Forwarder", tracking: "", photos: 9, status: "已出货", shipTime: "2026-12-24 10:13", freightPay: "Prepaid", paid: "是", confirmed: "是", flow: "CN Cus", address: "2345423423", company: "姚罐罐公司公司", receiver: "fdgh gfgh", phone: "2343243434", email: "67777777@6850.com", createdAt: "2026-12-23 12:00:00", expressAc: "123321", shipAmount: "570.00", productAmount: "570.00", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 60 }] },
        { id: "DNCN418926122396", so: "CS0988/4189/0576", customer: "4189", fromWh: "WH049", packWh: "WH049", qty: 34, shipMode: "Sea", express: "Forwarder", tracking: "Unit 6-7,11/F,HoLikenter,6ShaTsuiRoad &&TsuenWan&&Hongkong", photos: 5, status: "已出货", shipTime: "2026-12-24 09:51", freightPay: "Prepaid", paid: "是", confirmed: "是", flow: "CN HK DE Cus", address: "Unit 6-7,11/F,HoLikenter,6ShaTsuiRoad, TsuenWan, Hongkong", company: "姚罐罐公司公司", receiver: "fdgh gfgh", phone: "2343243434", email: "67777777@6850.com", createdAt: "2026-12-23 09:00:00", expressAc: "123321", shipAmount: "323.00", productAmount: "323.00", discount: "0.00", freight: "0.00", extra: "0.00", packNote: "", remark: "", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 34 }] }
      ],
      forwardLists: [
        { id: "FL-20261224-DE", receiveDate: "2026-12-24", fromWh: "WH852", toWh: "WH049", area: "DE", orderCount: 1, cartonCount: 1, weight: "11111.00", status: "已接收", shipped: 1, pending: 0, packingCount: 0, receiver: "admin", receiveAt: "2026-12-24 09:50", dns: ["DNCN418926122396"], cartons: [{ no: "CTN01", qty: 34, size: "38*34*24cm", weight: "11111.00", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 34 }] }] },
        { id: "FL-20261224-HK", receiveDate: "2026-12-24", fromWh: "WH755", toWh: "WH852", area: "HK", orderCount: 2, cartonCount: 2, weight: "12222.00", status: "待接收", shipped: 0, pending: 2, packingCount: 0, receiver: "", receiveAt: "", dns: ["DNCN4189261225100", "DNCN418926122497"], cartons: [{ no: "CTN01", qty: 10, size: "38*34*24cm", weight: "6111.00", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 10 }] }, { no: "CTN02", qty: 60, size: "45*35*28cm", weight: "6111.00", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 60 }] }] },
        { id: "FL-20261223-HK", receiveDate: "2026-12-23", fromWh: "WH755", toWh: "WH852", area: "HK", orderCount: 2, cartonCount: 2, weight: "122222.00", status: "已接收", shipped: 2, pending: 0, packingCount: 0, receiver: "admin", receiveAt: "2026-12-23 16:00", dns: ["DNCN418926122499", "DNCN418926122498"], cartons: [{ no: "CTN01", qty: 10, size: "38*34*24cm", weight: "61111.00", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 10 }] }] },
        { id: "FL-20261218-HK", receiveDate: "2026-12-18", fromWh: "WH755", toWh: "WH852", area: "HK", orderCount: 1, cartonCount: 485, weight: "4482.70", status: "已接收", shipped: 1, pending: 0, packingCount: 0, receiver: "admin", receiveAt: "2026-12-18 11:00", dns: ["DNCN418926122497"], cartons: [{ no: "CTN01", qty: 60, size: "38*34*24cm", weight: "20.00", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 60 }] }] },
        { id: "FL-20261217-HK", receiveDate: "2026-12-17", fromWh: "WH755", toWh: "WH852", area: "HK", orderCount: 27, cartonCount: 725, weight: "6626.40", status: "待接收", shipped: 26, pending: 1, packingCount: 0, receiver: "", receiveAt: "", dns: ["DNCN418926122396"], cartons: [{ no: "CTN01", qty: 34, size: "38*34*24cm", weight: "18.00", lines: [{ sku: "CS-AMS349MD", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 34 }] }] },
        { id: "FL-20261217-US", receiveDate: "2026-12-17", fromWh: "WH852", toWh: "WH001", area: "US", orderCount: 2, cartonCount: 7, weight: "53.70", status: "待接收", shipped: 0, pending: 2, packingCount: 0, receiver: "", receiveAt: "", dns: ["DNCN418926122396"], cartons: [{ no: "CTN01", qty: 12, size: "36*25*23cm", weight: "8.00", lines: [{ sku: "CS-RBS951BL", customerSku: "", barcode: "", customerNote: "", loc: "", pack: "", label: "", qty: 12 }] }] }
      ],
      b2dOrders: [
        { id: "HK-3915029", region: "HK", chip: "立即处理订单", isNew: false, customer: "3751", customerName: "Kamil Lowczynski", products: "CS-IP2100SL*3,CS-NK5CHL*1", receiver: "123", express: "CS - USPS", tracking: "GS-0214545", customerPo: "", invoiceNo: "", status: "Processing", insurance: "No", myib: "Already Uploaded", orderDate: "2026-11-07 15:03", processDate: "2026-11-12 15:37", freight: "13.66", amount: "41.26USD", vat: "0.00", duty: "4.60", desc: "", remark: "", company: "", country: "USA", email: "", phone: "456", state: "Delaware", city: "Cheswold", zip: "19936", address: "", address2: "", shipWh: "WH852", lines: [{ sku: "CS-IP2100SL", qty: 3, pid: "12" }, { sku: "CS-NK5CHL", qty: 1, pid: "31321" }] },
        { id: "HK-3915013", region: "HK", chip: "立即处理订单", isNew: true, customer: "HS001", customerName: "HS001", products: "CS-ACT015CL*2", receiver: "2ssaf", express: "CS - USPS", tracking: "", customerPo: "", invoiceNo: "", status: "Processing", insurance: "No", myib: "Not Uploaded", orderDate: "2026-11-05 17:13", processDate: "2026-11-05 17:48", freight: "8.00", amount: "20.00USD", vat: "0.00", duty: "0.00", desc: "", remark: "", company: "", country: "USA", email: "", phone: "", state: "", city: "", zip: "", address: "", address2: "", shipWh: "WH852", lines: [{ sku: "CS-ACT015CL", qty: 2, pid: "" }] },
        { id: "HK-3914973", region: "HK", chip: "生产中", isNew: true, customer: "4189", customerName: "4189", products: "CS-APR210VX*10,CS-APR210VX*5", receiver: "1111111111111111111111", express: "CS - USPS", tracking: "", customerPo: "", invoiceNo: "", status: "Processing", insurance: "No", myib: "Not Uploaded", orderDate: "2026-10-14 17:53", processDate: "2026-10-19 09:10", freight: "12.00", amount: "80.00USD", vat: "0.00", duty: "0.00", desc: "", remark: "", company: "", country: "USA", email: "", phone: "", state: "", city: "", zip: "", address: "", address2: "", shipWh: "WH852", lines: [{ sku: "CS-APR210VX", qty: 15, pid: "" }] },
        { id: "HK-3914966", region: "HK", chip: "生产中", isNew: true, customer: "4189", customerName: "4189", products: "CS-PSA039LS*1", receiver: "Ruth", express: "CS - USPS", tracking: "", customerPo: "", invoiceNo: "", status: "Processing", insurance: "No", myib: "Not Uploaded", orderDate: "2026-09-24 11:53", processDate: "2026-10-14 14:50", freight: "8.00", amount: "18.00USD", vat: "0.00", duty: "0.00", desc: "", remark: "", company: "", country: "USA", email: "", phone: "", state: "", city: "", zip: "", address: "", address2: "", shipWh: "WH852", lines: [{ sku: "CS-PSA039LS", qty: 1, pid: "" }] },
        { id: "HK-3914963", region: "HK", chip: "欠货", isNew: true, customer: "646", customerName: "Cora 梁", products: "CS-DEP510SL*1", receiver: "Cora 梁", express: "UPS", tracking: "457758840411332608", customerPo: "", invoiceNo: "", status: "Processing", insurance: "No", myib: "Not Uploaded", orderDate: "2026-09-17 08:43", processDate: "2026-10-14 14:50", freight: "18.00", amount: "36.00USD", vat: "0.00", duty: "0.00", desc: "", remark: "", company: "", country: "USA", email: "", phone: "", state: "", city: "", zip: "", address: "", address2: "", shipWh: "WH852", lines: [{ sku: "CS-DEP510SL", qty: 1, pid: "" }] },
        { id: "US-3914001", region: "US", chip: "立即处理订单", isNew: false, customer: "1001", customerName: "US Demo", products: "CS-RBS951BL*12", receiver: "Alex", express: "UPS", tracking: "", customerPo: "", invoiceNo: "", status: "Processing", insurance: "No", myib: "Not Uploaded", orderDate: "2026-12-20 11:00", processDate: "2026-12-20 11:20", freight: "10.00", amount: "48.00USD", vat: "0.00", duty: "0.00", desc: "", remark: "", company: "", country: "USA", email: "", phone: "", state: "", city: "", zip: "", address: "", address2: "", shipWh: "WH001", lines: [{ sku: "CS-RBS951BL", qty: 12, pid: "" }] },
        { id: "DE-3913877", region: "DE", chip: "立即处理订单", isNew: false, customer: "3751", customerName: "DE Demo", products: "CS-DLM606VX*1", receiver: "Mia", express: "DHL -DE", tracking: "", customerPo: "", invoiceNo: "", status: "Processing", insurance: "No", myib: "Not Uploaded", orderDate: "2026-12-18 09:00", processDate: "2026-12-18 09:20", freight: "6.00", amount: "15.00EUR", vat: "0.00", duty: "0.00", desc: "", remark: "", company: "", country: "Germany", email: "", phone: "", state: "", city: "", zip: "", address: "", address2: "", shipWh: "WH049", lines: [{ sku: "CS-DLM606VX", qty: 1, pid: "" }] }
      ],
      pendingNew: { 立即处理订单: 1, 生产中: 3, 欠货: 1 },
      deliveryOrders: [
        { id: "HK-3671113", region: "HK", tab: "待发货", customer: "1001", tracking: "", express: "UPS", products: "CS-RBS951BL*12", country: "FRANCE", orderDate: "2025-09-02 22:54", shipDate: "", freight: "102.48", qty: 12, amount: "246.51USD", vat: "0.00", duty: "0.00", customerPo: "", desc: "", remark: "", receiver: "VAES Jean-Christophe VOLTISSIMO", company: "VJC TRADING SAS / Voltissimo", email: "vaesjc@gmail.com", phone: "0630105977", state: "Occitanie", city: "Cabestany", zip: "66330", address: "18 CHEMIN DE ST GAUDERIQUE", shipWh: "WH852", status: "Processing", processDate: "2025-09-03 09:00", hasTool: "", invoiceNo: "", queryNo: "", abnormal: false },
        { id: "HK-3455639", region: "HK", tab: "待发货", customer: "120", tracking: "", express: "HJ", products: "CS-HDM4DB*1", country: "NEW ZEALAND", orderDate: "2024-10-02 10:45", shipDate: "", freight: "12.00", qty: 1, amount: "20.00USD", vat: "0.00", duty: "0.00", customerPo: "", desc: "", remark: "", receiver: "", company: "", email: "", phone: "", state: "", city: "", zip: "", address: "", shipWh: "WH852", status: "Processing", processDate: "", hasTool: "", invoiceNo: "", queryNo: "", abnormal: false },
        { id: "HK-3140673", region: "HK", tab: "待发货", customer: "120A", tracking: "", express: "HJ", products: "", country: "NEW ZEALAND", orderDate: "2023-05-25 10:27", shipDate: "", freight: "12.00", qty: 1, amount: "18.00USD", vat: "0.00", duty: "0.00", customerPo: "", desc: "", remark: "", receiver: "", company: "", email: "", phone: "", state: "", city: "", zip: "", address: "", shipWh: "WH852", status: "Processing", processDate: "", hasTool: "", invoiceNo: "", queryNo: "", abnormal: false },
        { id: "HK-3103886", region: "HK", tab: "已发货", customer: "1869", tracking: "94001112", express: "CS - USPS", products: "", country: "USA", orderDate: "2023-03-22 00:24", shipDate: "2023-03-23 10:00", freight: "8.00", qty: 1, amount: "16.00USD", vat: "0.00", duty: "0.00", customerPo: "", desc: "", remark: "", receiver: "", company: "", email: "", phone: "", state: "", city: "", zip: "", address: "", shipWh: "WH852", status: "Shipped", processDate: "2023-03-22 08:00", hasTool: "", invoiceNo: "", queryNo: "", abnormal: false },
        { id: "HK-3053409", region: "HK", tab: "异常订单", customer: "120A", tracking: "", express: "DHL -DE", products: "", country: "NEW ZEALAND", orderDate: "2022-12-29 13:31", shipDate: "", freight: "20.00", qty: 1, amount: "30.00USD", vat: "0.00", duty: "0.00", customerPo: "", desc: "", remark: "地址异常", receiver: "", company: "", email: "", phone: "", state: "", city: "", zip: "", address: "", shipWh: "WH852", status: "Exception", processDate: "", hasTool: "", invoiceNo: "", queryNo: "", abnormal: true }
      ],
      fees: [
        { id: "AF202600095", region: "HK", orderNo: "3817517", customer: "3448", type: "Reshipment Fee", amount: "6.80", remark: "9436 2112 0624 1474 7693 90", feeOrder: "AF202600095", date: "2026-08-04 14:36" },
        { id: "AF202600094", region: "HK", orderNo: "3859743", customer: "564", type: "Reshipment Fee", amount: "7.50", remark: "9418 4112 06241446 890433", feeOrder: "AF202600094", date: "2026-07-22 14:40" },
        { id: "AF202600089", region: "HK", orderNo: "3852394", customer: "564", type: "Reshipment Fee", amount: "6.25", remark: "9400 1112 06241442 8504 48", feeOrder: "AF202600089", date: "2026-07-09 10:45" },
        { id: "AF202600081", region: "HK", orderNo: "3835048", customer: "564", type: "Reshipment Fee", amount: "6.20", remark: "9400111206241455 520031", feeOrder: "AF202600081", date: "2026-06-18 17:39" },
        { id: "AF202600070", region: "HK", orderNo: "3824213", customer: "HS001", type: "Return Fee", amount: "6.80", remark: "9400 1112 0624 1401 725145", feeOrder: "AF202600070", date: "2026-05-08 10:18" }
      ],
      cancels: [
        { id: "HK-3915030", region: "HK", customer: "HS001", products: "CS-IP2100SL*3,CS-NK5CHL*1", express: "CS - USPS", receiver: "123", reason: "", status: "Confirm", date: "2026-11-27 11:18", amount: "41.26", freight: "13.66", currency: "USD" },
        { id: "HK-3915031", region: "HK", customer: "3751", products: "CS-IP2100SL*3,CS-NK5CHL*1", express: "CS - USPS", receiver: "123", reason: "", status: "Confirm", date: "2026-11-27 11:16", amount: "41.26", freight: "13.66", currency: "USD" },
        { id: "HK-3915032", region: "HK", customer: "HS001", products: "CS-IP2100SL*3,CS-NK5CHL*1", express: "CS - USPS", receiver: "123", reason: "", status: "Confirm", date: "2026-11-27 11:02", amount: "41.26", freight: "13.66", currency: "USD" },
        { id: "HK-3902862", region: "HK", customer: "4189", products: "CS-APR210VX*1", express: "CS - USPS", receiver: "Ruth", reason: "客户取消", status: "Pending", date: "2026-11-20 09:10", amount: "18.00", freight: "8.00", currency: "USD" }
      ],
      returns: [
        { id: "CS0167/3751/0008CR", pi: "CS0167/3751/0008CR", type: "Return&Refund", qty: 1, amount: "15.00 EUR", orderTime: "2026-12-29 11:38", orderNo: "DE-3913877", source: "零售退货退款", warehouse: "WH049", files: 0, flow: "业务员 区域经理 WH049", customer: "3751", remark: "", lines: [{ sku: "CS-DLM606VX", price: "15.00", qty: 1 }] },
        { id: "CS0167/3751/0007CR", pi: "CS0167/3751/0007CR", type: "Return&Refund", qty: 2, amount: "9.00 EUR", orderTime: "2026-12-29 11:36", orderNo: "DE-3913877", source: "零售退货退款", warehouse: "WH049", files: 0, flow: "业务员 区域经理 WH049", customer: "3751", remark: "", lines: [{ sku: "CS-DLM606VX", price: "4.50", qty: 2 }] },
        { id: "CS0169/2077/0053CR", pi: "CS0169/2077/0053CR", type: "Return&Refund", qty: 1, amount: "12.00 EUR", orderTime: "2026-12-29 10:55", orderNo: "DE-3913936", source: "零售退货退款", warehouse: "WH049", files: 0, flow: "业务员 区域经理 WH049", customer: "2077", remark: "", lines: [{ sku: "CS-DLM606VX", price: "12.00", qty: 1 }] },
        { id: "CS0139/3686/0005CR", pi: "CS0139/3686/0005CR", type: "Return&Refund", qty: 1, amount: "10.00 EUR", orderTime: "2026-12-29 10:49", orderNo: "DE-3914643", source: "零售退货退款", warehouse: "WH049", files: 0, flow: "业务员 区域经理 WH049", customer: "3686", remark: "", lines: [{ sku: "CS-DLM606VX", price: "10.00", qty: 1 }] },
        { id: "CS0139/3686/0004CR", pi: "CS0139/3686/0004CR", type: "Return&Refund", qty: 1, amount: "5.50 EUR", orderTime: "2026-12-29 10:44", orderNo: "DE-3914643", source: "零售退货退款", warehouse: "WH049", files: 0, flow: "业务员 区域经理 WH049", customer: "3686", remark: "", lines: [{ sku: "CS-DLM606VX", price: "5.50", qty: 1 }] }
      ],
      invoices: [
        { id: "INV202610029662", region: "HK", customer: "3999", orders: "HK-3915049", qty: 10, freight: "32.00", amount: "204.80", weight: "0.84", date: "2026-12-08 01:00", country: "Canada", company: "BATTERY WORLD (GRANDE PRAIRIE) INC.", productAmount: "144.00", lines: [{ orderNo: "HK-3915049", sku: "CS-GXT300TW", qty: 1, pid: "", price: "6.00", freight: "3.20", amount: "9.20", weight: "0.08", queryNo: "" }] },
        { id: "INV202600021378", region: "HK", customer: "4189", orders: "HK-3915046", qty: 12, freight: "339.69", amount: "525.69", weight: "2.35", date: "2026-11-16 16:28", country: "Germany", company: "姚罐罐公司公司", productAmount: "186.00", lines: [{ orderNo: "HK-3915046", sku: "CS-AMS349MD", qty: 12, pid: "", price: "15.50", freight: "28.30", amount: "43.80", weight: "0.20", queryNo: "" }] },
        { id: "INV202600021376", region: "HK", customer: "4189", orders: "HK-3915039", qty: 3, freight: "20.50", amount: "52.00", weight: "0.97", date: "2026-11-12 16:16", country: "Germany", company: "姚罐罐公司公司", productAmount: "31.50", lines: [{ orderNo: "HK-3915039", sku: "CS-AMS349MD", qty: 3, pid: "", price: "10.50", freight: "6.83", amount: "17.33", weight: "0.32", queryNo: "" }] },
        { id: "INV202600021372", region: "HK", customer: "3751", orders: "HK-3915028 HK-3915026 HK-3915024 HK-3915025 HK-3915023 HK-3915021", qty: 21, freight: "81.96", amount: "240.36", weight: "0.97", date: "2026-11-07 14:55", country: "USA", company: "Kamil Lowczynski", productAmount: "158.40", lines: [{ orderNo: "HK-3915028", sku: "CS-IP2100SL", qty: 3, pid: "12", price: "8.00", freight: "4.00", amount: "12.00", weight: "0.12", queryNo: "" }] },
        { id: "INV202600021364", region: "HK", customer: "4189", orders: "HK-3914982", qty: 15, freight: "21.00", amount: "58.50", weight: "0.74", date: "2026-10-30 01:00", country: "Germany", company: "姚罐罐公司公司", productAmount: "37.50", lines: [{ orderNo: "HK-3914982", sku: "CS-APR210VX", qty: 15, pid: "", price: "2.50", freight: "1.40", amount: "3.90", weight: "0.05", queryNo: "" }] }
      ],
      expressCompanies: [
        { id: "EX-01", name: "DE DHL(excluding tax)", warehouse: "WH049", paused: "Yes", pauseReason: "无优惠", remark: "", operator: "admin", createdAt: "2026-01-10 10:00" },
        { id: "EX-02", name: "DHL -DE", warehouse: "WH049", paused: "Yes", pauseReason: "暂停", remark: "", operator: "admin", createdAt: "2026-01-10 10:00" },
        { id: "EX-03", name: "YS", warehouse: "WH852", paused: "No", pauseReason: "", remark: "", operator: "admin", createdAt: "2025-08-01 09:00" },
        { id: "EX-04", name: "ZT", warehouse: "WH852", paused: "No", pauseReason: "", remark: "", operator: "admin", createdAt: "2025-08-01 09:00" },
        { id: "EX-05", name: "UPS Standard", warehouse: "WH049", paused: "No", pauseReason: "", remark: "", operator: "admin", createdAt: "2025-08-01 09:00" },
        { id: "EX-06", name: "CS - USPS", warehouse: "WH852", paused: "No", pauseReason: "", remark: "", operator: "admin", createdAt: "2025-08-01 09:00" },
        { id: "EX-07", name: "UPS", warehouse: "WH001", paused: "No", pauseReason: "", remark: "", operator: "admin", createdAt: "2025-08-01 09:00" }
      ],
      expressCountries: [
        { id: "EC-01", name: "B.Post -Japan (Register)", warehouse: "WH852", country: "Japan", battery: "Yes", remark: "", operator: "admin", createdAt: "2026-03-01 10:00" },
        { id: "EC-02", name: "B.Post -Japan (Standard)", warehouse: "WH852", country: "Japan", battery: "Yes", remark: "", operator: "admin", createdAt: "2026-03-01 10:00" },
        { id: "EC-03", name: "ChunHua", warehouse: "WH852", country: "Kazakhstan", battery: "Yes", remark: "", operator: "admin", createdAt: "2026-03-01 10:00" },
        { id: "EC-04", name: "ChunHua", warehouse: "WH852", country: "Russia", battery: "No", remark: "", operator: "admin", createdAt: "2026-03-01 10:00" },
        { id: "EC-05", name: "ChunHua", warehouse: "WH852", country: "USA", battery: "Yes", remark: "", operator: "admin", createdAt: "2026-03-01 10:00" }
      ],
      zipcodes: [
        { id: "ZIP-01", prefix: "340", area: "区域八", country: "USA", express: "UPS MI" },
        { id: "ZIP-02", prefix: "099", area: "区域八", country: "USA", express: "UPS MI" },
        { id: "ZIP-03", prefix: "098", area: "区域八", country: "USA", express: "UPS MI" },
        { id: "ZIP-04", prefix: "097", area: "区域八", country: "USA", express: "UPS MI" },
        { id: "ZIP-05", prefix: "096", area: "区域八", country: "USA", express: "UPS MI" },
        { id: "ZIP-06", prefix: "900", area: "区域一", country: "USA", express: "UPS" },
        { id: "ZIP-07", prefix: "100", area: "区域二", country: "USA", express: "CS - USPS" }
      ]
    };
  }

  function load() {
    try {
      const raw = localStorage.getItem(KEY);
      if (raw) {
        const data = JSON.parse(raw);
        if (data && data.b2bOrders) return data;
      }
    } catch (err) {}
    const data = seed();
    save(data);
    return data;
  }
  function save(data) {
    localStorage.setItem(KEY, JSON.stringify(data));
  }

  window.OPS_DATA = {
    load,
    save,
    clone,
    nowText,
    today,
    reset() {
      localStorage.removeItem(KEY);
      return load();
    }
  };
})();
