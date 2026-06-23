if (!("finalizeConstruction" in ViewPU.prototype)) {
    Reflect.set(ViewPU.prototype, "finalizeConstruction", () => { });
}
interface ScientificCalculator_Params {
    currentInput?: string;
    resultDisplay?: string;
    history?: string[];
    currentTabIndex?: number;
    isDegreeMode?: boolean;
    tabsController?: TabsController;
    unitValue?: string;
    unitResult?: string;
    unitTypeIndex?: number;
    eqA?: string;
    eqB?: string;
    eqC?: string;
    eqResult?: string;
    matrixA?: number[][];
    matrixB?: number[][];
    matrixRes?: string;
    isTablet?: boolean;
    mediaQueryListener?: mediaquery.MediaQueryListener | null;
    onMediaChange?;
}
import mediaquery from "@ohos:mediaquery";
// ==================== 增强版数学解析器 ====================
class MathParser {
    private tokens: string[] = [];
    private pos: number = 0;
    private isDegree: boolean = false; // 全局角度模式
    constructor(isDegree: boolean) {
        this.isDegree = isDegree;
    }
    parse(expression: string): number {
        let expr = expression;
        // 1. 预处理：移除空格
        expr = expr.replace(/\s+/g, '');
        // 2. 词法分析：支持数字、函数、运算符、度数符号
        this.tokens = expr.match(/(\d+\.?\d*)|([a-zA-Z]+)|([\+\-\*\/$$\^])|(°)|(!)/g) || [];
        this.pos = 0;
        if (this.tokens.length === 0)
            return 0;
        try {
            let result = this.parseExpression();
            if (this.pos < this.tokens.length) {
                throw new Error("Invalid syntax");
            }
            return result;
        }
        catch (e) {
            throw new Error("Parse Error");
        }
    }
    // 层级1: 加减法
    private parseExpression(): number {
        let left = this.parseTerm();
        while (this.pos < this.tokens.length) {
            let op = this.tokens[this.pos];
            if (op === '+') {
                this.pos++;
                left += this.parseTerm();
            }
            else if (op === '-') {
                this.pos++;
                left -= this.parseTerm();
            }
            else {
                break;
            }
        }
        return left;
    }
    // 层级2: 乘除法
    private parseTerm(): number {
        let left = this.parsePower();
        while (this.pos < this.tokens.length) {
            let op = this.tokens[this.pos];
            if (op === '*') {
                this.pos++;
                left *= this.parsePower();
            }
            else if (op === '/') {
                this.pos++;
                let divisor = this.parsePower();
                if (divisor === 0)
                    throw new Error("Divide by zero");
                left /= divisor;
            }
            else {
                break;
            }
        }
        return left;
    }
    // 层级3: 幂运算 + 一元正负号
    private parsePower(): number {
        // 处理一元正负号
        if (this.pos < this.tokens.length) {
            let token = this.tokens[this.pos];
            if (token === '-') {
                this.pos++;
                return -this.parsePower();
            }
            if (token === '+') {
                this.pos++;
                return this.parsePower();
            }
        }
        let left = this.parseFactor();
        if (this.pos < this.tokens.length && this.tokens[this.pos] === '^') {
            this.pos++;
            let right = this.parsePower(); // 右结合
            return Math.pow(left, right);
        }
        return left;
    }
    // 层级4: 基础元素 (数字、函数、括号、常量) + 后缀运算符 (°, !)
    private parseFactor(): number {
        if (this.pos >= this.tokens.length)
            throw new Error("Unexpected end");
        let token = this.tokens[this.pos];
        let value: number;
        // 处理括号
        if (token === '(') {
            this.pos++;
            value = this.parseExpression();
            if (this.pos >= this.tokens.length || this.tokens[this.pos] !== ')')
                throw new Error("Missing )");
            this.pos++;
        }
        // 处理数字
        else if (!isNaN(parseFloat(token))) {
            value = parseFloat(token);
            this.pos++;
        }
        // 处理函数和常量
        else if (/[a-zA-Z]+/.test(token)) {
            let funcName = token.toLowerCase();
            this.pos++;
            // 处理常量 pi 和 e
            if (funcName === 'pi') {
                value = Math.PI;
            }
            else if (funcName === 'e') {
                value = Math.E;
            }
            else {
                // 处理函数
                if (this.pos >= this.tokens.length || this.tokens[this.pos] !== '(') {
                    throw new Error("Missing ( after function");
                }
                this.pos++; // skip (
                let arg = this.parseExpression();
                if (this.pos >= this.tokens.length || this.tokens[this.pos] !== ')')
                    throw new Error("Missing ) after function arg");
                this.pos++; // skip )
                let radArg = this.isDegree ? arg * Math.PI / 180 : arg;
                if (funcName === 'sin')
                    value = Math.sin(radArg);
                else if (funcName === 'cos')
                    value = Math.cos(radArg);
                else if (funcName === 'tan')
                    value = Math.tan(radArg);
                else if (funcName === 'asin') {
                    let res = Math.asin(arg);
                    value = this.isDegree ? res * 180 / Math.PI : res;
                }
                else if (funcName === 'acos') {
                    let res = Math.acos(arg);
                    value = this.isDegree ? res * 180 / Math.PI : res;
                }
                else if (funcName === 'atan') {
                    let res = Math.atan(arg);
                    value = this.isDegree ? res * 180 / Math.PI : res;
                }
                else if (funcName === 'log')
                    value = Math.log10(arg);
                else if (funcName === 'ln')
                    value = Math.log(arg);
                else if (funcName === 'sqrt')
                    value = Math.sqrt(arg);
                else if (funcName === 'abs')
                    value = Math.abs(arg);
                else
                    throw new Error("Unknown function");
            }
        }
        else {
            throw new Error("Unexpected token");
        }
        // 处理后缀运算符 (如 ° 和 !)
        while (this.pos < this.tokens.length) {
            let nextToken = this.tokens[this.pos];
            if (nextToken === '°') {
                this.pos++;
                if (!this.isDegree) {
                    value = value * Math.PI / 180;
                }
            }
            else if (nextToken === '!') {
                this.pos++;
                value = this.factorial(value);
            }
            else {
                break;
            }
        }
        return value;
    }
    // 阶乘辅助函数
    private factorial(n: number): number {
        if (n < 0)
            return NaN;
        if (Math.floor(n) !== n)
            return NaN;
        if (n === 0 || n === 1)
            return 1;
        let res = 1;
        for (let i = 2; i <= n; i++)
            res *= i;
        return res;
    }
}
class CalcEngine {
    static evaluate(expr: string, isDegree: boolean): string {
        try {
            // 预处理：自动补全右括号
            let openBrackets = 0;
            for (let char of expr) {
                if (char === '(')
                    openBrackets++;
                if (char === ')')
                    openBrackets--;
            }
            while (openBrackets > 0) {
                expr += ')';
                openBrackets--;
            }
            let parser = new MathParser(isDegree);
            let result = parser.parse(expr);
            if (isNaN(result) || !isFinite(result))
                return "错误";
            // 保留精度
            return String(Math.round(result * 1000000000) / 1000000000);
        }
        catch (e) {
            return "语法错误";
        }
    }
}
class ScientificCalculator extends ViewPU {
    constructor(parent, params, __localStorage, elmtId = -1, paramsLambda = undefined, extraInfo) {
        super(parent, __localStorage, elmtId, extraInfo);
        if (typeof paramsLambda === "function") {
            this.paramsGenerator_ = paramsLambda;
        }
        this.__currentInput = new ObservedPropertySimplePU('', this, "currentInput");
        this.__resultDisplay = new ObservedPropertySimplePU('0', this, "resultDisplay");
        this.__history = new ObservedPropertyObjectPU([], this, "history");
        this.__currentTabIndex = new ObservedPropertySimplePU(0, this, "currentTabIndex");
        this.__isDegreeMode = new ObservedPropertySimplePU(true, this, "isDegreeMode");
        this.tabsController = new TabsController();
        this.__unitValue = new ObservedPropertySimplePU('1', this, "unitValue");
        this.__unitResult = new ObservedPropertySimplePU('', this, "unitResult");
        this.__unitTypeIndex = new ObservedPropertySimplePU(0, this, "unitTypeIndex");
        this.__eqA = new ObservedPropertySimplePU('1', this, "eqA");
        this.__eqB = new ObservedPropertySimplePU('0', this, "eqB");
        this.__eqC = new ObservedPropertySimplePU('0', this, "eqC");
        this.__eqResult = new ObservedPropertySimplePU('', this, "eqResult");
        this.__matrixA = new ObservedPropertyObjectPU([[1, 0], [0, 1]], this, "matrixA");
        this.__matrixB = new ObservedPropertyObjectPU([[1, 0], [0, 1]], this, "matrixB");
        this.__matrixRes = new ObservedPropertySimplePU('', this, "matrixRes");
        this.__isTablet = new ObservedPropertySimplePU(false, this, "isTablet");
        this.mediaQueryListener = null;
        this.onMediaChange = (result: mediaquery.MediaQueryResult) => {
            if (result.matches) {
                this.isTablet = true;
            }
            else {
                this.isTablet = false;
            }
        };
        this.setInitiallyProvidedValue(params);
        this.finalizeConstruction();
    }
    setInitiallyProvidedValue(params: ScientificCalculator_Params) {
        if (params.currentInput !== undefined) {
            this.currentInput = params.currentInput;
        }
        if (params.resultDisplay !== undefined) {
            this.resultDisplay = params.resultDisplay;
        }
        if (params.history !== undefined) {
            this.history = params.history;
        }
        if (params.currentTabIndex !== undefined) {
            this.currentTabIndex = params.currentTabIndex;
        }
        if (params.isDegreeMode !== undefined) {
            this.isDegreeMode = params.isDegreeMode;
        }
        if (params.tabsController !== undefined) {
            this.tabsController = params.tabsController;
        }
        if (params.unitValue !== undefined) {
            this.unitValue = params.unitValue;
        }
        if (params.unitResult !== undefined) {
            this.unitResult = params.unitResult;
        }
        if (params.unitTypeIndex !== undefined) {
            this.unitTypeIndex = params.unitTypeIndex;
        }
        if (params.eqA !== undefined) {
            this.eqA = params.eqA;
        }
        if (params.eqB !== undefined) {
            this.eqB = params.eqB;
        }
        if (params.eqC !== undefined) {
            this.eqC = params.eqC;
        }
        if (params.eqResult !== undefined) {
            this.eqResult = params.eqResult;
        }
        if (params.matrixA !== undefined) {
            this.matrixA = params.matrixA;
        }
        if (params.matrixB !== undefined) {
            this.matrixB = params.matrixB;
        }
        if (params.matrixRes !== undefined) {
            this.matrixRes = params.matrixRes;
        }
        if (params.isTablet !== undefined) {
            this.isTablet = params.isTablet;
        }
        if (params.mediaQueryListener !== undefined) {
            this.mediaQueryListener = params.mediaQueryListener;
        }
        if (params.onMediaChange !== undefined) {
            this.onMediaChange = params.onMediaChange;
        }
    }
    updateStateVars(params: ScientificCalculator_Params) {
    }
    purgeVariableDependenciesOnElmtId(rmElmtId) {
        this.__currentInput.purgeDependencyOnElmtId(rmElmtId);
        this.__resultDisplay.purgeDependencyOnElmtId(rmElmtId);
        this.__history.purgeDependencyOnElmtId(rmElmtId);
        this.__currentTabIndex.purgeDependencyOnElmtId(rmElmtId);
        this.__isDegreeMode.purgeDependencyOnElmtId(rmElmtId);
        this.__unitValue.purgeDependencyOnElmtId(rmElmtId);
        this.__unitResult.purgeDependencyOnElmtId(rmElmtId);
        this.__unitTypeIndex.purgeDependencyOnElmtId(rmElmtId);
        this.__eqA.purgeDependencyOnElmtId(rmElmtId);
        this.__eqB.purgeDependencyOnElmtId(rmElmtId);
        this.__eqC.purgeDependencyOnElmtId(rmElmtId);
        this.__eqResult.purgeDependencyOnElmtId(rmElmtId);
        this.__matrixA.purgeDependencyOnElmtId(rmElmtId);
        this.__matrixB.purgeDependencyOnElmtId(rmElmtId);
        this.__matrixRes.purgeDependencyOnElmtId(rmElmtId);
        this.__isTablet.purgeDependencyOnElmtId(rmElmtId);
    }
    aboutToBeDeleted() {
        this.__currentInput.aboutToBeDeleted();
        this.__resultDisplay.aboutToBeDeleted();
        this.__history.aboutToBeDeleted();
        this.__currentTabIndex.aboutToBeDeleted();
        this.__isDegreeMode.aboutToBeDeleted();
        this.__unitValue.aboutToBeDeleted();
        this.__unitResult.aboutToBeDeleted();
        this.__unitTypeIndex.aboutToBeDeleted();
        this.__eqA.aboutToBeDeleted();
        this.__eqB.aboutToBeDeleted();
        this.__eqC.aboutToBeDeleted();
        this.__eqResult.aboutToBeDeleted();
        this.__matrixA.aboutToBeDeleted();
        this.__matrixB.aboutToBeDeleted();
        this.__matrixRes.aboutToBeDeleted();
        this.__isTablet.aboutToBeDeleted();
        SubscriberManager.Get().delete(this.id__());
        this.aboutToBeDeletedInternal();
    }
    private __currentInput: ObservedPropertySimplePU<string>;
    get currentInput() {
        return this.__currentInput.get();
    }
    set currentInput(newValue: string) {
        this.__currentInput.set(newValue);
    }
    private __resultDisplay: ObservedPropertySimplePU<string>;
    get resultDisplay() {
        return this.__resultDisplay.get();
    }
    set resultDisplay(newValue: string) {
        this.__resultDisplay.set(newValue);
    }
    private __history: ObservedPropertyObjectPU<string[]>;
    get history() {
        return this.__history.get();
    }
    set history(newValue: string[]) {
        this.__history.set(newValue);
    }
    private __currentTabIndex: ObservedPropertySimplePU<number>;
    get currentTabIndex() {
        return this.__currentTabIndex.get();
    }
    set currentTabIndex(newValue: number) {
        this.__currentTabIndex.set(newValue);
    }
    private __isDegreeMode: ObservedPropertySimplePU<boolean>; // 默认角度制
    get isDegreeMode() {
        return this.__isDegreeMode.get();
    }
    set isDegreeMode(newValue: boolean) {
        this.__isDegreeMode.set(newValue);
    }
    private tabsController: TabsController;
    private __unitValue: ObservedPropertySimplePU<string>;
    get unitValue() {
        return this.__unitValue.get();
    }
    set unitValue(newValue: string) {
        this.__unitValue.set(newValue);
    }
    private __unitResult: ObservedPropertySimplePU<string>;
    get unitResult() {
        return this.__unitResult.get();
    }
    set unitResult(newValue: string) {
        this.__unitResult.set(newValue);
    }
    private __unitTypeIndex: ObservedPropertySimplePU<number>;
    get unitTypeIndex() {
        return this.__unitTypeIndex.get();
    }
    set unitTypeIndex(newValue: number) {
        this.__unitTypeIndex.set(newValue);
    }
    private __eqA: ObservedPropertySimplePU<string>;
    get eqA() {
        return this.__eqA.get();
    }
    set eqA(newValue: string) {
        this.__eqA.set(newValue);
    }
    private __eqB: ObservedPropertySimplePU<string>;
    get eqB() {
        return this.__eqB.get();
    }
    set eqB(newValue: string) {
        this.__eqB.set(newValue);
    }
    private __eqC: ObservedPropertySimplePU<string>;
    get eqC() {
        return this.__eqC.get();
    }
    set eqC(newValue: string) {
        this.__eqC.set(newValue);
    }
    private __eqResult: ObservedPropertySimplePU<string>;
    get eqResult() {
        return this.__eqResult.get();
    }
    set eqResult(newValue: string) {
        this.__eqResult.set(newValue);
    }
    private __matrixA: ObservedPropertyObjectPU<number[][]>;
    get matrixA() {
        return this.__matrixA.get();
    }
    set matrixA(newValue: number[][]) {
        this.__matrixA.set(newValue);
    }
    private __matrixB: ObservedPropertyObjectPU<number[][]>;
    get matrixB() {
        return this.__matrixB.get();
    }
    set matrixB(newValue: number[][]) {
        this.__matrixB.set(newValue);
    }
    private __matrixRes: ObservedPropertySimplePU<string>;
    get matrixRes() {
        return this.__matrixRes.get();
    }
    set matrixRes(newValue: string) {
        this.__matrixRes.set(newValue);
    }
    // 大小屏适配状态
    private __isTablet: ObservedPropertySimplePU<boolean>;
    get isTablet() {
        return this.__isTablet.get();
    }
    set isTablet(newValue: boolean) {
        this.__isTablet.set(newValue);
    }
    private mediaQueryListener: mediaquery.MediaQueryListener | null;
    // 监听屏幕尺寸变化
    private onMediaChange;
    aboutToAppear() {
        let condition = '(min-width: 600vp)';
        try {
            this.mediaQueryListener = mediaquery.matchMediaSync(condition);
            this.isTablet = this.mediaQueryListener.matches;
            this.mediaQueryListener.on('change', this.onMediaChange);
        }
        catch (e) {
            console.error("MediaQuery init error: " + e);
        }
    }
    aboutToDisappear() {
        if (this.mediaQueryListener) {
            this.mediaQueryListener.off('change', this.onMediaChange);
        }
    }
    initialRender() {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(276:5)", "entry");
            Column.width('100%');
            Column.height('100%');
            Column.backgroundColor('#F5F5F5');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create("多功能科学计算器");
            Text.debugLine("entry/src/main/ets/pages/Index.ets(277:7)", "entry");
            Text.fontSize(24);
            Text.fontWeight(FontWeight.Bold);
            Text.margin({ top: 20, bottom: 10 });
            Text.fontColor('#333333');
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Tabs.create({ barPosition: BarPosition.Start, index: this.currentTabIndex, controller: this.tabsController });
            Tabs.debugLine("entry/src/main/ets/pages/Index.ets(283:7)", "entry");
            Tabs.barMode(BarMode.Scrollable);
            Tabs.layoutWeight(1);
            Tabs.animationDuration(200);
            Tabs.onChange((index: number) => { this.currentTabIndex = index; });
        }, Tabs);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TabContent.create(() => {
                this.CalculatorPage.bind(this)();
            });
            TabContent.tabBar("科学计算");
            TabContent.debugLine("entry/src/main/ets/pages/Index.ets(284:9)", "entry");
        }, TabContent);
        TabContent.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TabContent.create(() => {
                this.HistoryPage.bind(this)();
            });
            TabContent.tabBar("历史记录");
            TabContent.debugLine("entry/src/main/ets/pages/Index.ets(285:9)", "entry");
        }, TabContent);
        TabContent.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TabContent.create(() => {
                this.UnitConverterPage.bind(this)();
            });
            TabContent.tabBar("单位换算");
            TabContent.debugLine("entry/src/main/ets/pages/Index.ets(286:9)", "entry");
        }, TabContent);
        TabContent.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TabContent.create(() => {
                this.EquationPage.bind(this)();
            });
            TabContent.tabBar("方程求解");
            TabContent.debugLine("entry/src/main/ets/pages/Index.ets(287:9)", "entry");
        }, TabContent);
        TabContent.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TabContent.create(() => {
                this.MatrixPage.bind(this)();
            });
            TabContent.tabBar("矩阵运算");
            TabContent.debugLine("entry/src/main/ets/pages/Index.ets(288:9)", "entry");
        }, TabContent);
        TabContent.pop();
        Tabs.pop();
        Column.pop();
    }
    // ==================== 页面1: 科学计算 (完全保持原样) ====================
    CalculatorPage(parent = null) {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(303:5)", "entry");
            Column.width('100%');
            Column.height('100%');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            // 显示屏
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(305:7)", "entry");
            // 显示屏
            Column.width('100%');
            // 显示屏
            Column.backgroundColor(Color.White);
            // 显示屏
            Column.padding(10);
            // 显示屏
            Column.borderRadius({ topLeft: 20, topRight: 20 });
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(306:9)", "entry");
            Row.width('90%');
            Row.height(40);
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(this.isDegreeMode ? "DEG" : "RAD");
            Text.debugLine("entry/src/main/ets/pages/Index.ets(307:11)", "entry");
            Text.fontSize(14);
            Text.fontColor('#007DFF');
            Text.margin({ right: 10 });
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(this.currentInput);
            Text.debugLine("entry/src/main/ets/pages/Index.ets(311:11)", "entry");
            Text.fontSize(24);
            Text.fontColor('#666666');
            Text.layoutWeight(1);
            Text.textAlign(TextAlign.End);
        }, Text);
        Text.pop();
        Row.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(this.resultDisplay);
            Text.debugLine("entry/src/main/ets/pages/Index.ets(320:9)", "entry");
            Text.fontSize(40);
            Text.fontWeight(FontWeight.Bold);
            Text.width('90%');
            Text.textAlign(TextAlign.End);
            Text.height(60);
        }, Text);
        Text.pop();
        // 显示屏
        Column.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            // 科学函数按钮行
            Grid.create();
            Grid.debugLine("entry/src/main/ets/pages/Index.ets(333:7)", "entry");
            // 科学函数按钮行
            Grid.columnsTemplate('1fr 1fr 1fr 1fr 1fr');
            // 科学函数按钮行
            Grid.rowsTemplate('1fr 1fr 1fr');
            // 科学函数按钮行
            Grid.width('95%');
            // 科学函数按钮行
            Grid.height(150);
            // 科学函数按钮行
            Grid.margin({ top: 10 });
        }, Grid);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            ForEach.create();
            const forEachItemGenFunction = _item => {
                const btn = _item;
                {
                    const itemCreation2 = (elmtId, isInitialRender) => {
                        GridItem.create(() => { }, false);
                        GridItem.debugLine("entry/src/main/ets/pages/Index.ets(339:11)", "entry");
                    };
                    const observedDeepRender = () => {
                        this.observeComponentCreation2(itemCreation2, GridItem);
                        this.observeComponentCreation2((elmtId, isInitialRender) => {
                            If.create();
                            if (btn === 'AC') {
                                this.ifElseBranchUpdateFunction(0, () => {
                                    this.CalcButton.bind(this)('AC', '#FF5722');
                                });
                            }
                            else {
                                this.ifElseBranchUpdateFunction(1, () => {
                                    this.CalcButton.bind(this)(btn, '#E8E8E8');
                                });
                            }
                        }, If);
                        If.pop();
                        GridItem.pop();
                    };
                    observedDeepRender();
                }
            };
            this.forEachUpdateFunction(elmtId, [
                'sin', 'cos', 'tan', '(', ')',
                'log', 'ln', 'sqrt', '^', '°',
                'pi', 'e', '!', '1/x', 'AC'
            ], forEachItemGenFunction);
        }, ForEach);
        ForEach.pop();
        // 科学函数按钮行
        Grid.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            // 数字与运算按钮
            Grid.create();
            Grid.debugLine("entry/src/main/ets/pages/Index.ets(355:7)", "entry");
            // 数字与运算按钮
            Grid.columnsTemplate('1fr 1fr 1fr 1fr 1fr');
            // 数字与运算按钮
            Grid.rowsTemplate('1fr 1fr 1fr 1fr');
            // 数字与运算按钮
            Grid.width('95%');
            // 数字与运算按钮
            Grid.height(250);
            // 数字与运算按钮
            Grid.margin({ top: 10 });
        }, Grid);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            ForEach.create();
            const forEachItemGenFunction = _item => {
                const btn = _item;
                {
                    const itemCreation2 = (elmtId, isInitialRender) => {
                        GridItem.create(() => { }, false);
                        GridItem.debugLine("entry/src/main/ets/pages/Index.ets(360:11)", "entry");
                    };
                    const observedDeepRender = () => {
                        this.observeComponentCreation2(itemCreation2, GridItem);
                        this.observeComponentCreation2((elmtId, isInitialRender) => {
                            If.create();
                            if (btn === '=') {
                                this.ifElseBranchUpdateFunction(0, () => {
                                    this.CalcButton.bind(this)(btn, '#4CAF50');
                                });
                            }
                            else if (btn === 'DEG' || btn === 'Mode') {
                                this.ifElseBranchUpdateFunction(1, () => {
                                    this.CalcButton.bind(this)(this.isDegreeMode ? "DEG" : "RAD", '#007DFF');
                                });
                            }
                            else if (['/', '*', '-', '+'].includes(btn)) {
                                this.ifElseBranchUpdateFunction(2, () => {
                                    this.CalcButton.bind(this)(btn, '#FF9800');
                                });
                            }
                            else {
                                this.ifElseBranchUpdateFunction(3, () => {
                                    this.CalcButton.bind(this)(btn, '#FFFFFF');
                                });
                            }
                        }, If);
                        If.pop();
                        GridItem.pop();
                    };
                    observedDeepRender();
                }
            };
            this.forEachUpdateFunction(elmtId, ['7', '8', '9', '/', 'DEG',
                '4', '5', '6', '*', 'DEL',
                '1', '2', '3', '-', 'HIST',
                '0', '.', '=', '+', 'Mode'], forEachItemGenFunction);
        }, ForEach);
        ForEach.pop();
        // 数字与运算按钮
        Grid.pop();
        Column.pop();
    }
    CalcButton(label: string, bgColor: string, parent = null) {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel(label);
            Button.debugLine("entry/src/main/ets/pages/Index.ets(385:5)", "entry");
            Button.width('90%');
            Button.height('90%');
            Button.fontSize(18);
            Button.backgroundColor(bgColor);
            Button.fontColor(bgColor === '#FFFFFF' ? '#333333' : Color.White);
            Button.onClick(() => this.handleInput(label));
        }, Button);
        Button.pop();
    }
    handleInput(btn: string) {
        if (btn === '=') {
            let res = CalcEngine.evaluate(this.currentInput, this.isDegreeMode);
            this.resultDisplay = res;
            if (res !== "错误" && res !== "语法错误") {
                this.history.unshift(`${this.currentInput} =${res}`);
            }
        }
        else if (btn === 'DEG' || btn === 'RAD' || btn === 'Mode') {
            this.isDegreeMode = !this.isDegreeMode;
        }
        else if (btn === 'AC') {
            this.currentInput = '';
            this.resultDisplay = '0';
        }
        else if (btn === 'DEL') {
            this.currentInput = this.currentInput.slice(0, -1);
        }
        else if (btn === 'HIST') {
            this.tabsController.changeIndex(1);
        }
        else if (btn === '1/x') {
            this.currentInput += '1/(';
        }
        else {
            // 智能输入逻辑
            let lastChar = this.currentInput.slice(-1);
            let needMultiply = false;
            // 1. 检查是否需要自动添加乘号 (隐式乘法)
            if (['(', 'pi', 'e', 'sin', 'cos', 'tan', 'log', 'ln', 'sqrt'].includes(btn)) {
                if (lastChar >= '0' && lastChar <= '9' || lastChar === ')' || lastChar === '°' || lastChar === '!' || lastChar === 'e' || lastChar === 'i') {
                    needMultiply = true;
                }
            }
            else if (!isNaN(parseFloat(btn))) {
                if (lastChar === ')' || lastChar === '°' || lastChar === '!' || lastChar === 'e' || lastChar === 'i') {
                    needMultiply = true;
                }
            }
            if (needMultiply) {
                this.currentInput += '*';
            }
            // 2. 追加输入
            if (['sin', 'cos', 'tan', 'log', 'ln', 'sqrt'].includes(btn)) {
                this.currentInput += btn + '(';
            }
            else {
                this.currentInput += btn;
            }
        }
    }
    // ==================== 其他页面 (增加平板居中适配) ====================
    HistoryPage(parent = null) {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(444:5)", "entry");
            Row.width('100%');
            Row.height('100%');
            Row.justifyContent(FlexAlign.Center);
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(445:7)", "entry");
            Column.width(this.isTablet ? '70%' : '100%');
            Column.height('100%');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            If.create();
            if (this.history.length === 0) {
                this.ifElseBranchUpdateFunction(0, () => {
                    this.observeComponentCreation2((elmtId, isInitialRender) => {
                        Text.create('暂无历史记录');
                        Text.debugLine("entry/src/main/ets/pages/Index.ets(447:11)", "entry");
                        Text.fontSize(18);
                        Text.fontColor('#999999');
                        Text.margin({ top: 50 });
                    }, Text);
                    Text.pop();
                });
            }
            else {
                this.ifElseBranchUpdateFunction(1, () => {
                    this.observeComponentCreation2((elmtId, isInitialRender) => {
                        List.create();
                        List.debugLine("entry/src/main/ets/pages/Index.ets(449:11)", "entry");
                        List.width('100%');
                        List.layoutWeight(1);
                        List.padding({ left: 10, right: 10 });
                    }, List);
                    this.observeComponentCreation2((elmtId, isInitialRender) => {
                        ForEach.create();
                        const forEachItemGenFunction = _item => {
                            const item = _item;
                            {
                                const itemCreation = (elmtId, isInitialRender) => {
                                    ViewStackProcessor.StartGetAccessRecordingFor(elmtId);
                                    ListItem.create(deepRenderFunction, true);
                                    if (!isInitialRender) {
                                        ListItem.pop();
                                    }
                                    ViewStackProcessor.StopGetAccessRecording();
                                };
                                const itemCreation2 = (elmtId, isInitialRender) => {
                                    ListItem.create(deepRenderFunction, true);
                                    ListItem.debugLine("entry/src/main/ets/pages/Index.ets(451:15)", "entry");
                                };
                                const deepRenderFunction = (elmtId, isInitialRender) => {
                                    itemCreation(elmtId, isInitialRender);
                                    this.observeComponentCreation2((elmtId, isInitialRender) => {
                                        Text.create(item);
                                        Text.debugLine("entry/src/main/ets/pages/Index.ets(452:17)", "entry");
                                        Text.width('90%');
                                        Text.padding(15);
                                        Text.backgroundColor(Color.White);
                                        Text.borderRadius(10);
                                        Text.fontSize(18);
                                        Text.margin({ top: 5, bottom: 5 });
                                    }, Text);
                                    Text.pop();
                                    ListItem.pop();
                                };
                                this.observeComponentCreation2(itemCreation2, ListItem);
                                ListItem.pop();
                            }
                        };
                        this.forEachUpdateFunction(elmtId, this.history, forEachItemGenFunction);
                    }, ForEach);
                    ForEach.pop();
                    List.pop();
                });
            }
        }, If);
        If.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('清空历史');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(457:9)", "entry");
            Button.backgroundColor('#FF5722');
            Button.margin({ bottom: 20, top: 10 });
            Button.onClick(() => this.history = []);
        }, Button);
        Button.pop();
        Column.pop();
        Row.pop();
    }
    UnitConverterPage(parent = null) {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(468:5)", "entry");
            Row.width('100%');
            Row.height('100%');
            Row.justifyContent(FlexAlign.Center);
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(469:7)", "entry");
            Column.width(this.isTablet ? '60%' : '100%');
            Column.height('100%');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('单位换算');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(470:9)", "entry");
            Text.fontSize(20);
            Text.margin({ top: 20, bottom: 20 });
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(471:9)", "entry");
            Row.margin({ bottom: 20 });
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('长度');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(472:11)", "entry");
            Button.onClick(() => this.unitTypeIndex = 0);
            Button.backgroundColor(this.unitTypeIndex === 0 ? '#007DFF' : '#CCCCCC');
        }, Button);
        Button.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('重量');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(473:11)", "entry");
            Button.onClick(() => this.unitTypeIndex = 1);
            Button.backgroundColor(this.unitTypeIndex === 1 ? '#007DFF' : '#CCCCCC');
        }, Button);
        Button.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('温度');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(474:11)", "entry");
            Button.onClick(() => this.unitTypeIndex = 2);
            Button.backgroundColor(this.unitTypeIndex === 2 ? '#007DFF' : '#CCCCCC');
        }, Button);
        Button.pop();
        Row.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TextInput.create({ placeholder: '输入数值', text: this.unitValue });
            TextInput.debugLine("entry/src/main/ets/pages/Index.ets(476:9)", "entry");
            TextInput.type(InputType.Number);
            TextInput.width('80%');
            TextInput.height(50);
            TextInput.onChange((value: string) => { this.unitValue = value; this.convertUnit(parseFloat(value)); });
        }, TextInput);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(`结果: ${this.unitResult}`);
            Text.debugLine("entry/src/main/ets/pages/Index.ets(478:9)", "entry");
            Text.fontSize(24);
            Text.margin({ top: 20 });
            Text.fontWeight(FontWeight.Bold);
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(this.getUnitDesc());
            Text.debugLine("entry/src/main/ets/pages/Index.ets(479:9)", "entry");
            Text.fontSize(14);
            Text.fontColor('#666666');
            Text.margin({ top: 10 });
        }, Text);
        Text.pop();
        Column.pop();
        Row.pop();
    }
    convertUnit(val: number) {
        if (isNaN(val)) {
            this.unitResult = "请输入数字";
            return;
        }
        if (this.unitTypeIndex === 0)
            this.unitResult = `${val * 100} 厘米`;
        else if (this.unitTypeIndex === 1)
            this.unitResult = `${val * 1000} 克`;
        else
            this.unitResult = `${(val * 9 / 5 + 32).toFixed(2)} 华氏度`;
    }
    getUnitDesc(): string {
        if (this.unitTypeIndex === 0)
            return "米 换算为 厘米";
        if (this.unitTypeIndex === 1)
            return "千克 换算为 克";
        return "摄氏度 换算为 华氏度";
    }
    EquationPage(parent = null) {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(503:5)", "entry");
            Row.width('100%');
            Row.height('100%');
            Row.justifyContent(FlexAlign.Center);
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(504:7)", "entry");
            Column.width(this.isTablet ? '60%' : '100%');
            Column.height('100%');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create("一元二次方程求解");
            Text.debugLine("entry/src/main/ets/pages/Index.ets(505:9)", "entry");
            Text.fontSize(20);
            Text.margin({ top: 20, bottom: 10 });
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('格式: ax² + bx + c = 0');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(506:9)", "entry");
            Text.fontColor('#666666');
            Text.margin({ bottom: 20 });
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(507:9)", "entry");
            Row.width('95%');
            Row.justifyContent(FlexAlign.Center);
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TextInput.create({ placeholder: 'a', text: this.eqA });
            TextInput.debugLine("entry/src/main/ets/pages/Index.ets(508:11)", "entry");
            TextInput.width('25%');
            TextInput.type(InputType.Number);
            TextInput.onChange((v: string) => this.eqA = v);
        }, TextInput);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('x² + ');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(509:11)", "entry");
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TextInput.create({ placeholder: 'b', text: this.eqB });
            TextInput.debugLine("entry/src/main/ets/pages/Index.ets(510:11)", "entry");
            TextInput.width('25%');
            TextInput.type(InputType.Number);
            TextInput.onChange((v: string) => this.eqB = v);
        }, TextInput);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('x + ');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(511:11)", "entry");
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            TextInput.create({ placeholder: 'c', text: this.eqC });
            TextInput.debugLine("entry/src/main/ets/pages/Index.ets(512:11)", "entry");
            TextInput.width('25%');
            TextInput.type(InputType.Number);
            TextInput.onChange((v: string) => this.eqC = v);
        }, TextInput);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(' = 0');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(513:11)", "entry");
        }, Text);
        Text.pop();
        Row.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('求解');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(515:9)", "entry");
            Button.width('60%');
            Button.margin({ top: 30 });
            Button.backgroundColor('#007DFF');
            Button.onClick(() => this.solveEquation());
        }, Button);
        Button.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(this.eqResult);
            Text.debugLine("entry/src/main/ets/pages/Index.ets(516:9)", "entry");
            Text.fontSize(18);
            Text.margin({ top: 20 });
            Text.padding(10);
            Text.backgroundColor(Color.White);
            Text.width('90%');
            Text.borderRadius(10);
        }, Text);
        Text.pop();
        Column.pop();
        Row.pop();
    }
    solveEquation() {
        let a = parseFloat(this.eqA);
        let b = parseFloat(this.eqB);
        let c = parseFloat(this.eqC);
        if (isNaN(a) || isNaN(b) || isNaN(c)) {
            this.eqResult = "请输入有效数字";
            return;
        }
        if (a === 0) {
            this.eqResult = `一元一次方程解: x = ${-c / b}`;
            return;
        }
        let delta = b * b - 4 * a * c;
        if (delta > 0) {
            let x1 = (-b + Math.sqrt(delta)) / (2 * a);
            let x2 = (-b - Math.sqrt(delta)) / (2 * a);
            this.eqResult = `Δ>0, 两实根:\nx1 = ${x1.toFixed(4)}\nx2 =${x2.toFixed(4)}`;
        }
        else if (delta === 0) {
            let x = -b / (2 * a);
            this.eqResult = `Δ=0, 唯一实根:\nx = ${x.toFixed(4)}`;
        }
        else {
            let real = -b / (2 * a);
            let imag = Math.sqrt(-delta) / (2 * a);
            this.eqResult = `Δ<0, 共轭复根:\n${real.toFixed(4)} ±${imag.toFixed(4)}i`;
        }
    }
    MatrixPage(parent = null) {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(542:5)", "entry");
            Row.width('100%');
            Row.height('100%');
            Row.justifyContent(FlexAlign.Center);
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(543:7)", "entry");
            Column.width(this.isTablet ? '70%' : '100%');
            Column.height('100%');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('矩阵运算 (2x2演示)');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(544:9)", "entry");
            Text.fontSize(20);
            Text.margin({ top: 20, bottom: 10 });
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(545:9)", "entry");
            Row.width('100%');
            Row.justifyContent(FlexAlign.SpaceEvenly);
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(546:11)", "entry");
            Column.width('45%');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('矩阵 A');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(547:13)", "entry");
            Text.fontWeight(FontWeight.Bold);
        }, Text);
        Text.pop();
        this.MatrixInputView.bind(this)(ObservedObject.GetRawObject(this.matrixA), (i: number, j: number, val: number) => {
            let newArr: number[][] = [];
            for (let r = 0; r < this.matrixA.length; r++) {
                newArr[r] = [...this.matrixA[r]];
            }
            newArr[i][j] = val;
            this.matrixA = newArr;
        });
        Column.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(554:11)", "entry");
            Column.width('45%');
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('矩阵 B');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(555:13)", "entry");
            Text.fontWeight(FontWeight.Bold);
        }, Text);
        Text.pop();
        this.MatrixInputView.bind(this)(ObservedObject.GetRawObject(this.matrixB), (i: number, j: number, val: number) => {
            let newArr: number[][] = [];
            for (let r = 0; r < this.matrixB.length; r++) {
                newArr[r] = [...this.matrixB[r]];
            }
            newArr[i][j] = val;
            this.matrixB = newArr;
        });
        Column.pop();
        Row.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Row.create();
            Row.debugLine("entry/src/main/ets/pages/Index.ets(563:9)", "entry");
            Row.margin({ top: 20 });
            Row.justifyContent(FlexAlign.SpaceEvenly);
            Row.width('100%');
        }, Row);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('A + B');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(564:11)", "entry");
            Button.onClick(() => this.doMatrixOp('add'));
        }, Button);
        Button.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('A × B');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(565:11)", "entry");
            Button.onClick(() => this.doMatrixOp('mul'));
        }, Button);
        Button.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Button.createWithLabel('det(A)');
            Button.debugLine("entry/src/main/ets/pages/Index.ets(566:11)", "entry");
            Button.onClick(() => this.doMatrixOp('det'));
        }, Button);
        Button.pop();
        Row.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create('结果:');
            Text.debugLine("entry/src/main/ets/pages/Index.ets(568:9)", "entry");
            Text.margin({ top: 20 });
        }, Text);
        Text.pop();
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Text.create(this.matrixRes);
            Text.debugLine("entry/src/main/ets/pages/Index.ets(569:9)", "entry");
            Text.height(100);
            Text.width('90%');
            Text.backgroundColor(Color.White);
            Text.borderRadius(10);
            Text.padding(10);
            Text.textAlign(TextAlign.Center);
        }, Text);
        Text.pop();
        Column.pop();
        Row.pop();
    }
    MatrixInputView(matrix: number[][], onUpdate: (i: number, j: number, val: number) => void, parent = null) {
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            Column.create();
            Column.debugLine("entry/src/main/ets/pages/Index.ets(580:5)", "entry");
        }, Column);
        this.observeComponentCreation2((elmtId, isInitialRender) => {
            ForEach.create();
            const forEachItemGenFunction = _item => {
                const i = _item;
                this.observeComponentCreation2((elmtId, isInitialRender) => {
                    Row.create();
                    Row.debugLine("entry/src/main/ets/pages/Index.ets(582:9)", "entry");
                }, Row);
                this.observeComponentCreation2((elmtId, isInitialRender) => {
                    ForEach.create();
                    const forEachItemGenFunction = _item => {
                        const j = _item;
                        this.observeComponentCreation2((elmtId, isInitialRender) => {
                            TextInput.create({ text: `${matrix[i][j]}` });
                            TextInput.debugLine("entry/src/main/ets/pages/Index.ets(584:13)", "entry");
                            TextInput.width(50);
                            TextInput.height(40);
                            TextInput.type(InputType.Number);
                            TextInput.onChange((val: string) => { onUpdate(i, j, parseFloat(val) || 0); });
                        }, TextInput);
                    };
                    this.forEachUpdateFunction(elmtId, [0, 1], forEachItemGenFunction);
                }, ForEach);
                ForEach.pop();
                Row.pop();
            };
            this.forEachUpdateFunction(elmtId, [0, 1], forEachItemGenFunction);
        }, ForEach);
        ForEach.pop();
        Column.pop();
    }
    doMatrixOp(type: string) {
        try {
            if (type === 'add') {
                let res = MatrixUtil.add(this.matrixA, this.matrixB);
                this.matrixRes = `A + B = \n[${res[0]}]\n[${res[1]}]`;
            }
            else if (type === 'mul') {
                let res = MatrixUtil.multiply(this.matrixA, this.matrixB);
                this.matrixRes = `A × B = \n[${res[0]}]\n[${res[1]}]`;
            }
            else if (type === 'det') {
                let d = MatrixUtil.det(this.matrixA);
                this.matrixRes = `det(A) = ${d}`;
            }
        }
        catch (e) {
            this.matrixRes = "计算错误";
        }
    }
    rerender() {
        this.updateDirtyElements();
    }
    static getEntryName(): string {
        return "ScientificCalculator";
    }
}
class MatrixUtil {
    static add(A: number[][], B: number[][]): number[][] {
        return A.map((row: number[], i: number) => row.map((val: number, j: number) => val + B[i][j]));
    }
    static multiply(A: number[][], B: number[][]): number[][] {
        let result: number[][] = [];
        for (let i = 0; i < A.length; i++) {
            result[i] = [];
            for (let j = 0; j < B[0].length; j++) {
                let sum = 0;
                for (let k = 0; k < A[0].length; k++) {
                    sum += A[i][k] * B[k][j];
                }
                result[i][j] = sum;
            }
        }
        return result;
    }
    static det(M: number[][]): number {
        if (M.length === 2) {
            return M[0][0] * M[1][1] - M[0][1] * M[1][0];
        }
        return 0;
    }
}
registerNamedRoute(() => new ScientificCalculator(undefined, {}), "", { bundleName: "com.samples.arktscalc", moduleName: "entry", pagePath: "pages/Index", pageFullPath: "entry/src/main/ets/pages/Index", integratedHsp: "false", moduleType: "followWithHap" });
