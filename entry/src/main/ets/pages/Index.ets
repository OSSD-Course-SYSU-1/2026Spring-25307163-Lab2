// Index.ets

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
    // 修正：正则中必须包含 ( 和 )，原代码的 $$ 会导致括号丢失
    this.tokens = expr.match(/(\d+\.?\d*)|([a-zA-Z]+)|([\+\-\*\/\(\)\^])|(°)|(!)/g) || [];
    this.pos = 0;

    if (this.tokens.length === 0) return 0;

    try {
      let result = this.parseExpression();
      if (this.pos < this.tokens.length) {
        throw new Error("Invalid syntax");
      }
      return result;
    } catch (e) {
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
      } else if (op === '-') {
        this.pos++;
        left -= this.parseTerm();
      } else {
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
      } else if (op === '/') {
        this.pos++;
        let divisor = this.parsePower();
        if (divisor === 0) throw new Error("Divide by zero");
        left /= divisor;
      } else {
        break;
      }
    }
    return left;
  }

  // 层级3: 幂运算 + 一元正负号
  // 修正：将负号处理移至幂运算层级，解决 -3^2 = -9 的问题 (原逻辑会算成 9)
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
    if (this.pos >= this.tokens.length) throw new Error("Unexpected end");
    let token = this.tokens[this.pos];
    let value: number;

    // 处理括号
    if (token === '(') {
      this.pos++;
      value = this.parseExpression();
      if (this.pos >= this.tokens.length || this.tokens[this.pos] !== ')') throw new Error("Missing )");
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

      // 修正：处理常量 pi 和 e
      if (funcName === 'pi') {
        value = Math.PI;
      } else if (funcName === 'e') {
        value = Math.E;
      } else {
        // 处理函数
        // 如果没有括号紧跟，某些函数可能不支持，这里强制要求括号
        if (this.pos >= this.tokens.length || this.tokens[this.pos] !== '(') {
          throw new Error("Missing ( after function");
        }
        this.pos++; // skip (
        let arg = this.parseExpression();
        if (this.pos >= this.tokens.length || this.tokens[this.pos] !== ')') throw new Error("Missing ) after function arg");
        this.pos++; // skip )

        let radArg = this.isDegree ? arg * Math.PI / 180 : arg;

        if (funcName === 'sin') value = Math.sin(radArg);
        else if (funcName === 'cos') value = Math.cos(radArg);
        else if (funcName === 'tan') value = Math.tan(radArg);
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
        else if (funcName === 'log') value = Math.log10(arg);
        else if (funcName === 'ln') value = Math.log(arg);
        else if (funcName === 'sqrt') value = Math.sqrt(arg);
        else if (funcName === 'abs') value = Math.abs(arg);
        else throw new Error("Unknown function");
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
      } else if (nextToken === '!') {
        this.pos++;
        value = this.factorial(value);
      } else {
        break;
      }
    }

    return value;
  }

  // 阶乘辅助函数
  private factorial(n: number): number {
    if (n < 0) return NaN;
    if (Math.floor(n) !== n) return NaN;
    if (n === 0 || n === 1) return 1;
    let res = 1;
    for (let i = 2; i <= n; i++) res *= i;
    return res;
  }
}

class CalcEngine {
  static evaluate(expr: string, isDegree: boolean): string {
    try {
      // 预处理：自动补全右括号
      let openBrackets = 0;
      for (let char of expr) {
        if (char === '(') openBrackets++;
        if (char === ')') openBrackets--;
      }
      while (openBrackets > 0) {
        expr += ')';
        openBrackets--;
      }

      let parser = new MathParser(isDegree);
      let result = parser.parse(expr);
      if (isNaN(result) || !isFinite(result)) return "错误";
      // 保留精度
      return String(Math.round(result * 1000000000) / 1000000000);
    } catch (e) {
      return "语法错误";
    }
  }
}

// MatrixUtil 和 UI 组件部分保持不变，仅修改 handleInput 逻辑
// ...

// ==================== UI 组件 ====================

@Entry
@Component
struct ScientificCalculator {
  @State currentInput: string = '';
  @State resultDisplay: string = '0';
  @State history: string[] = [];
  @State currentTabIndex: number = 0;
  @State isDegreeMode: boolean = true; // 默认角度制

  private tabsController: TabsController = new TabsController();

  @State unitValue: string = '1';
  @State unitResult: string = '';
  @State unitTypeIndex: number = 0;

  @State eqA: string = '1';
  @State eqB: string = '0';
  @State eqC: string = '0';
  @State eqResult: string = '';

  @State matrixA: number[][] = [[1, 0], [0, 1]];
  @State matrixB: number[][] = [[1, 0], [0, 1]];
  @State matrixRes: string = '';

  build() {
    Column() {
      Text("多功能科学计算器")
        .fontSize(24)
        .fontWeight(FontWeight.Bold)
        .margin({ top: 20, bottom: 10 })
        .fontColor('#333333')

      Tabs({ barPosition: BarPosition.Start, index: this.currentTabIndex, controller: this.tabsController }) {
        TabContent() { this.CalculatorPage() }.tabBar("科学计算")
        TabContent() { this.HistoryPage() }.tabBar("历史记录")
        TabContent() { this.UnitConverterPage() }.tabBar("单位换算")
        TabContent() { this.EquationPage() }.tabBar("方程求解")
        TabContent() { this.MatrixPage() }.tabBar("矩阵运算")
      }
      .barMode(BarMode.Scrollable)
      .layoutWeight(1)
      .animationDuration(200)
      .onChange((index: number) => { this.currentTabIndex = index; })
    }
    .width('100%')
    .height('100%')
    .backgroundColor('#F5F5F5')
  }

  // ==================== 页面1: 科学计算 ====================
  @Builder
  CalculatorPage() {
    Column() {
      // 显示屏
      Column() {
        Row() {
          Text(this.isDegreeMode ? "DEG" : "RAD")
            .fontSize(14)
            .fontColor('#007DFF')
            .margin({ right: 10 })
          Text(this.currentInput)
            .fontSize(24)
            .fontColor('#666666')
            .layoutWeight(1)
            .textAlign(TextAlign.End)
        }
        .width('90%')
        .height(40)

        Text(this.resultDisplay)
          .fontSize(40)
          .fontWeight(FontWeight.Bold)
          .width('90%')
          .textAlign(TextAlign.End)
          .height(60)
      }
      .width('100%')
      .backgroundColor(Color.White)
      .padding(10)
      .borderRadius({ topLeft: 20, topRight: 20 })

      // 科学函数按钮行
      Grid() {
        ForEach([
          'sin', 'cos', 'tan', '(', ')',
          'log', 'ln', 'sqrt', '^', '°',
          'pi', 'e', '!', '1/x', 'AC'
        ], (btn: string) => {
          GridItem() {
            if (btn === 'AC') {
              this.CalcButton('AC', '#FF5722')
            } else {
              this.CalcButton(btn, '#E8E8E8')
            }
          }
        })
      }
      .columnsTemplate('1fr 1fr 1fr 1fr 1fr')
      .rowsTemplate('1fr 1fr 1fr')
      .width('95%')
      .height(150)
      .margin({ top: 10 })

      // 数字与运算按钮
      Grid() {
        ForEach(['7', '8', '9', '/', 'DEG',
          '4', '5', '6', '*', 'DEL',
          '1', '2', '3', '-', 'HIST',
          '0', '.', '=', '+', 'Mode'], (btn: string) => {
          GridItem() {
            if (btn === '=') {
              this.CalcButton(btn, '#4CAF50')
            } else if (btn === 'DEG' || btn === 'Mode') {
              this.CalcButton(this.isDegreeMode ? "DEG" : "RAD", '#007DFF')
            } else if (['/', '*', '-', '+'].includes(btn)) {
              this.CalcButton(btn, '#FF9800')
            } else {
              this.CalcButton(btn, '#FFFFFF')
            }
          }
        })
      }
      .columnsTemplate('1fr 1fr 1fr 1fr 1fr')
      .rowsTemplate('1fr 1fr 1fr 1fr')
      .width('95%')
      .height(250)
      .margin({ top: 10 })
    }
    .width('100%')
    .height('100%')
  }

  @Builder
  CalcButton(label: string, bgColor: string) {
    Button(label)
      .width('90%')
      .height('90%')
      .fontSize(18)
      .backgroundColor(bgColor)
      .fontColor(bgColor === '#FFFFFF' ? '#333333' : Color.White)
      .onClick(() => this.handleInput(label))
  }

  handleInput(btn: string) {
    if (btn === '=') {
      let res = CalcEngine.evaluate(this.currentInput, this.isDegreeMode);
      this.resultDisplay = res;
      if (res !== "错误" && res !== "语法错误") {
        this.history.unshift(`${this.currentInput} =${res}`);
      }
    } else if (btn === 'DEG' || btn === 'RAD' || btn === 'Mode') {
      this.isDegreeMode = !this.isDegreeMode;
    } else if (btn === 'AC') {
      this.currentInput = '';
      this.resultDisplay = '0';
    } else if (btn === 'DEL') {
      this.currentInput = this.currentInput.slice(0, -1);
    } else if (btn === 'HIST') {
      this.tabsController.changeIndex(1);
    } else if (btn === '1/x') {
      this.currentInput += '1/(';
    } else {
      // 智能输入逻辑
      let lastChar = this.currentInput.slice(-1);
      let needMultiply = false;

      // 1. 检查是否需要自动添加乘号 (隐式乘法)
      // 情况A: 输入 (, pi, e, 函数 时，前面是数字、)、°、! (例如: 2(, )pi, 3sin)
      if (['(', 'pi', 'e', 'sin', 'cos', 'tan', 'log', 'ln', 'sqrt'].includes(btn)) {
        if (lastChar >= '0' && lastChar <= '9' || lastChar === ')' || lastChar === '°' || lastChar === '!' || lastChar === 'e' || lastChar === 'i') {
          needMultiply = true;
        }
      }
      // 情况B: 输入数字 时，前面是 )、°、!、pi、e (例如: )2, pi3)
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
      } else {
        this.currentInput += btn;
      }
    }
  }

  // ==================== 其他页面保持不变 ====================
  @Builder HistoryPage() {
    Column() {
      if (this.history.length === 0) {
        Text('暂无历史记录').fontSize(18).fontColor('#999999').margin({ top: 50 })
      } else {
        List() {
          ForEach(this.history, (item: string) => {
            ListItem() {
              Text(item).width('90%').padding(15).backgroundColor(Color.White).borderRadius(10).fontSize(18).margin({ top: 5, bottom: 5 })
            }
          })
        }.width('100%').layoutWeight(1).padding({ left: 10, right: 10 })
      }
      Button('清空历史').backgroundColor('#FF5722').margin({ bottom: 20, top: 10 }).onClick(() => this.history = [])
    }.width('100%').height('100%')
  }

  @Builder UnitConverterPage() {
    Column() {
      Text('单位换算').fontSize(20).margin({ top: 20, bottom: 20 })
      Row() {
        Button('长度').onClick(() => this.unitTypeIndex = 0).backgroundColor(this.unitTypeIndex === 0 ? '#007DFF' : '#CCCCCC')
        Button('重量').onClick(() => this.unitTypeIndex = 1).backgroundColor(this.unitTypeIndex === 1 ? '#007DFF' : '#CCCCCC')
        Button('温度').onClick(() => this.unitTypeIndex = 2).backgroundColor(this.unitTypeIndex === 2 ? '#007DFF' : '#CCCCCC')
      }.margin({ bottom: 20 })
      TextInput({ placeholder: '输入数值', text: this.unitValue }).type(InputType.Number).width('80%').height(50)
        .onChange((value: string) => { this.unitValue = value; this.convertUnit(parseFloat(value)); })
      Text(`结果: ${this.unitResult}`).fontSize(24).margin({ top: 20 }).fontWeight(FontWeight.Bold)
      Text(this.getUnitDesc()).fontSize(14).fontColor('#666666').margin({ top: 10 })
    }.width('100%').height('100%')
  }

  convertUnit(val: number) {
    if (isNaN(val)) { this.unitResult = "请输入数字"; return; }
    if (this.unitTypeIndex === 0) this.unitResult = `${val * 100} 厘米`;
    else if (this.unitTypeIndex === 1) this.unitResult = `${val * 1000} 克`;
    else this.unitResult = `${(val * 9/5 + 32).toFixed(2)} 华氏度`;
  }

  getUnitDesc(): string {
    if (this.unitTypeIndex === 0) return "米 换算为 厘米";
    if (this.unitTypeIndex === 1) return "千克 换算为 克";
    return "摄氏度 换算为 华氏度";
  }

  @Builder EquationPage() {
    Column() {
      Text("一元二次方程求解").fontSize(20).margin({ top: 20, bottom: 10 })
      Text('格式: ax² + bx + c = 0').fontColor('#666666').margin({ bottom: 20 })
      Row() {
        TextInput({ placeholder: 'a', text: this.eqA }).width('25%').type(InputType.Number).onChange((v: string) => this.eqA = v)
        Text('x² + ')
        TextInput({ placeholder: 'b', text: this.eqB }).width('25%').type(InputType.Number).onChange((v: string) => this.eqB = v)
        Text('x + ')
        TextInput({ placeholder: 'c', text: this.eqC }).width('25%').type(InputType.Number).onChange((v: string) => this.eqC = v)
        Text(' = 0')
      }.width('95%').justifyContent(FlexAlign.Center)
      Button('求解').width('60%').margin({ top: 30 }).backgroundColor('#007DFF').onClick(() => this.solveEquation())
      Text(this.eqResult).fontSize(18).margin({ top: 20 }).padding(10).backgroundColor(Color.White).width('90%').borderRadius(10)
    }.width('100%').height('100%')
  }

  solveEquation() {
    let a = parseFloat(this.eqA); let b = parseFloat(this.eqB); let c = parseFloat(this.eqC);
    if (isNaN(a) || isNaN(b) || isNaN(c)) { this.eqResult = "请输入有效数字"; return; }
    if (a === 0) { this.eqResult = `一元一次方程解: x = ${-c/b}`; return; }
    let delta = b * b - 4 * a * c;
    if (delta > 0) {
      let x1 = (-b + Math.sqrt(delta)) / (2 * a); let x2 = (-b - Math.sqrt(delta)) / (2 * a);
      this.eqResult = `Δ>0, 两实根:\nx1 = ${x1.toFixed(4)}\nx2 =${x2.toFixed(4)}`;
    } else if (delta === 0) { let x = -b / (2 * a); this.eqResult = `Δ=0, 唯一实根:\nx = ${x.toFixed(4)}`; }
    else {
      let real = -b / (2 * a); let imag = Math.sqrt(-delta) / (2 * a);
      this.eqResult = `Δ<0, 共轭复根:\n${real.toFixed(4)} ±${imag.toFixed(4)}i`;
    }
  }

  @Builder MatrixPage() {
    Column() {
      Text('矩阵运算 (2x2演示)').fontSize(20).margin({ top: 20, bottom: 10 })
      Row() {
        Column() {
          Text('矩阵 A').fontWeight(FontWeight.Bold)
          this.MatrixInputView(this.matrixA, (i: number, j: number, val: number) => {
            let newArr: number[][] = [];
            for(let r=0; r<this.matrixA.length; r++) { newArr[r] = [...this.matrixA[r]]; }
            newArr[i][j] = val; this.matrixA = newArr;
          })
        }.width('45%')
        Column() {
          Text('矩阵 B').fontWeight(FontWeight.Bold)
          this.MatrixInputView(this.matrixB, (i: number, j: number, val: number) => {
            let newArr: number[][] = [];
            for(let r=0; r<this.matrixB.length; r++) { newArr[r] = [...this.matrixB[r]]; }
            newArr[i][j] = val; this.matrixB = newArr;
          })
        }.width('45%')
      }.width('100%').justifyContent(FlexAlign.SpaceEvenly)
      Row() {
        Button('A + B').onClick(() => this.doMatrixOp('add'))
        Button('A × B').onClick(() => this.doMatrixOp('mul'))
        Button('det(A)').onClick(() => this.doMatrixOp('det'))
      }.margin({ top: 20 }).justifyContent(FlexAlign.SpaceEvenly).width('100%')
      Text('结果:').margin({ top: 20 })
      Text(this.matrixRes).height(100).width('90%').backgroundColor(Color.White).borderRadius(10).padding(10).textAlign(TextAlign.Center)
    }.width('100%').height('100%')
  }

  @Builder MatrixInputView(matrix: number[][], onUpdate: (i: number, j: number, val: number) => void) {
    Column() {
      ForEach([0, 1], (i: number) => {
        Row() {
          ForEach([0, 1], (j: number) => {
            TextInput({ text: `${matrix[i][j]}` }).width(50).height(40).type(InputType.Number)
              .onChange((val: string) => { onUpdate(i, j, parseFloat(val) || 0); })
          })
        }
      })
    }
  }

  doMatrixOp(type: string) {
    try {
      if (type === 'add') { let res = MatrixUtil.add(this.matrixA, this.matrixB); this.matrixRes = `A + B = \n[${res[0]}]\n[${res[1]}]`; }
      else if (type === 'mul') { let res = MatrixUtil.multiply(this.matrixA, this.matrixB); this.matrixRes = `A × B = \n[${res[0]}]\n[${res[1]}]`; }
      else if (type === 'det') { let d = MatrixUtil.det(this.matrixA); this.matrixRes = `det(A) = ${d}`; }
    } catch (e) { this.matrixRes = "计算错误"; }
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