module.exports={drills:[
  {
    "id": "count-warm",
    "lesson": "count",
    "title": "单位变化，系数也会变",
    "example": "同一段路，若 t 用秒、s 用米，s = 3t²。改用分钟 m 记时间，就要把每个 t 换成 60m：s = 3(60m)² = 10800m²（这里 m 是分钟数）。若路程再改成千米，右边整体除以 1000。",
    "name": "数量与单位",
    "question": "打包台上只剩 2 袋，每袋 2 条。厨房要记几条？",
    "answer": "4",
    "suffix": "条",
    "hints": [
      "把一袋看成一组。每组有两条，先数有几组，再算一共有几条。",
      "先认单位，再看数字。"
    ],
    "why": "厨房按条记。两袋各有两条，2 + 2 = 4 条。",
    "mistakes": {
      "2": "你记下了袋数。打开这两袋，把里面的小鱼干逐条数一遍。"
    },
    "level": "热身",
    "interval": false
  },
  {
    "id": "count-0",
    "lesson": "count",
    "title": "单位变化，系数也会变",
    "example": "同一段路，若 t 用秒、s 用米，s = 3t²。改用分钟 m 记时间，就要把每个 t 换成 60m：s = 3(60m)² = 10800m²（这里 m 是分钟数）。若路程再改成千米，右边整体除以 1000。",
    "name": "速度单位",
    "question": "跑步机匀速 12.6 千米／时。换成米／秒，速度是多少？",
    "answer": "7/2",
    "suffix": "米／秒",
    "hints": [
      "把千米和小时分别换成米和秒。",
      "用 12.6 × 1000 再除以一小时的秒数。"
    ],
    "why": "12600 ÷ 3600 = 7/2 米／秒。",
    "mistakes": {},
    "level": "基础",
    "interval": false
  },
  {
    "id": "count-1",
    "lesson": "count",
    "title": "单位变化，系数也会变",
    "example": "同一段路，若 t 用秒、s 用米，s = 3t²。改用分钟 m 记时间，就要把每个 t 换成 60m：s = 3(60m)² = 10800m²（这里 m 是分钟数）。若路程再改成千米，右边整体除以 1000。",
    "name": "二次项换元",
    "question": "位移 s = 5t²，s 用米，t 用秒。若改用分钟 u 和千米 S，写成 S = ku²，求 k。",
    "answer": "18",
    "suffix": "",
    "hints": [
      "等长的一分钟里，秒数是分钟数的 60 倍。",
      "先将 t = 60u 代入平方，再把整个结果由米换为千米。"
    ],
    "why": "S = 5(60u)² / 1000 = 18u²。",
    "mistakes": {
      "18000": "你算出的还是米，位移单位还要换成千米。",
      "0.3": "换算系数也在平方里面，60 要乘两次。"
    },
    "level": "进阶",
    "interval": false
  },
  {
    "id": "count-2",
    "lesson": "count",
    "title": "单位变化，系数也会变",
    "example": "同一段路，若 t 用秒、s 用米，s = 3t²。改用分钟 m 记时间，就要把每个 t 换成 60m：s = 3(60m)² = 10800m²（这里 m 是分钟数）。若路程再改成千米，右边整体除以 1000。",
    "name": "反求系数",
    "question": "位移 y = at² + 2t（米，秒）。用分钟 u 与千米 Y 表示时，Y = 9u² + 0.12u。求 a。",
    "answer": "5/2",
    "suffix": "",
    "hints": [
      "一次项和二次项分别换算，不要混在一起。",
      "将 t 换成 60u，右边整体除以 1000，再比较 u² 前的系数。"
    ],
    "why": "3600a / 1000 = 9，所以 a = 5/2。一次项 120 / 1000 = 0.12 也吻合。",
    "mistakes": {},
    "level": "挑战",
    "interval": false
  },
  {
    "id": "variable-warm",
    "lesson": "variable",
    "title": "变量能取哪些实数？",
    "example": "实数范围内，根号里面要 ≥ 0，分母不能为 0，两个条件要同时满足。例：√(x+2) / √(3−x) 要求 x ≥ −2 且 x < 3，写成 [−2,3)。方括号能取端点，圆括号不能。若中间挖掉一个点，用 ∪ 拼起两段。",
    "name": "变量与取值",
    "question": "原有 5 袋，卖出 2 袋。用 x 表示剩下的袋数，现在 x 等于几？",
    "answer": "3",
    "suffix": "袋",
    "hints": [
      "在这段故事里，x 只数完整的袋子。先把「原来有」和「卖出去」分开。",
      "变量有名字，也有允许的取值。"
    ],
    "why": "剩下 5 − 2 = 3 袋，所以这次记录 x = 3。",
    "mistakes": {
      "2": "2 是卖出的袋数。账本要记的是还留在摊上的袋数。",
      "6": "6 是剩下的鱼干条数。这里 x 记录的是袋数。"
    },
    "level": "热身",
    "interval": false
  },
  {
    "id": "variable-0",
    "lesson": "variable",
    "title": "变量能取哪些实数？",
    "example": "实数范围内，根号里面要 ≥ 0，分母不能为 0，两个条件要同时满足。例：√(x+2) / √(3−x) 要求 x ≥ −2 且 x < 3，写成 [−2,3)。方括号能取端点，圆括号不能。若中间挖掉一个点，用 ∪ 拼起两段。",
    "name": "含根号的分式",
    "question": "写出 f(x) = √(x−1) / √(5−x) 的定义域。",
    "answer": "[1,5)",
    "suffix": "",
    "hints": [
      "分别检查分子、分母里的根号。",
      "根号在分母时，里面的量必须严格大于 0。"
    ],
    "why": "x−1 ≥ 0 且 5−x > 0，取交集得 [1,5)。",
    "mistakes": {},
    "level": "基础",
    "interval": true
  },
  {
    "id": "variable-1",
    "lesson": "variable",
    "title": "变量能取哪些实数？",
    "example": "实数范围内，根号里面要 ≥ 0，分母不能为 0，两个条件要同时满足。例：√(x+2) / √(3−x) 要求 x ≥ −2 且 x < 3，写成 [−2,3)。方括号能取端点，圆括号不能。若中间挖掉一个点，用 ∪ 拼起两段。",
    "name": "端点的取舍",
    "question": "写出 f(x) = √(9−x²) / (x+3) 的定义域。",
    "answer": "(-3,3]",
    "suffix": "",
    "hints": [
      "从 9−x² ≥ 0 开始，先找到两个边界。",
      "把左右端点各代一次，哪一个会让分母为零？"
    ],
    "why": "−3 ≤ x ≤ 3，且 x ≠ −3，所以是 (−3,3]。",
    "mistakes": {},
    "level": "进阶",
    "interval": true
  },
  {
    "id": "variable-2",
    "lesson": "variable",
    "title": "变量能取哪些实数？",
    "example": "实数范围内，根号里面要 ≥ 0，分母不能为 0，两个条件要同时满足。例：√(x+2) / √(3−x) 要求 x ≥ −2 且 x < 3，写成 [−2,3)。方括号能取端点，圆括号不能。若中间挖掉一个点，用 ∪ 拼起两段。",
    "name": "挖掉一个点",
    "question": "写出 f(x) = √(4−x²) / (x−1) 的定义域。",
    "answer": "[-2,1)∪(1,2]",
    "suffix": "",
    "hints": [
      "平方不超过 4 的实数构成一段闭区间。",
      "分母为零的点落在区间内部。断开后，两边都不能包含这个点。"
    ],
    "why": "−2 ≤ x ≤ 2 且 x ≠ 1，故为 [−2,1) ∪ (1,2]。",
    "mistakes": {},
    "level": "挑战",
    "interval": true
  },
  {
    "id": "function-warm",
    "lesson": "function",
    "title": "把一个函数的输出当作下一个输入",
    "example": "若 f(x)=x²，g(x)=x−1，则 f(g(3))=f(2)=4，而 g(f(3))=g(9)=8。顺序很重要。遇到分段函数，每次先看这次输入满足哪一段；遇到根式或分式，内外两层都要有意义。",
    "name": "函数与对应",
    "question": "每袋固定 2 条。订单写着 f(5)，仓库要备多少条小鱼干？",
    "answer": "10",
    "suffix": "条",
    "hints": [
      "先看括号，里面是袋数。试着把每一袋的两条鱼都算进去。",
      "同一个输入，按同一个函数只能得到一个输出。"
    ],
    "why": "5 是输入，按每袋 2 条计算，f(5) = 2 × 5 = 10 条。",
    "mistakes": {
      "5": "5 是括号里的袋数。要交给仓库的是总条数，还差一次乘法。",
      "7": "多一袋就多 2 条。这里需要 5 份 2，把 5 和 2 相加只加了一次。"
    },
    "level": "热身",
    "interval": false
  },
  {
    "id": "function-0",
    "lesson": "function",
    "title": "把一个函数的输出当作下一个输入",
    "example": "若 f(x)=x²，g(x)=x−1，则 f(g(3))=f(2)=4，而 g(f(3))=g(9)=8。顺序很重要。遇到分段函数，每次先看这次输入满足哪一段；遇到根式或分式，内外两层都要有意义。",
    "name": "复合函数",
    "question": "设 f(x)=2x−3，g(x)=x²+1，求 f(g(−2))。",
    "answer": "7",
    "suffix": "",
    "hints": [
      "先算最内层。",
      "先平方再加 1，把结果整块送给 f。"
    ],
    "why": "g(−2) = 5，再算 f(5) = 10−3 = 7。",
    "mistakes": {},
    "level": "基础",
    "interval": false
  },
  {
    "id": "function-1",
    "lesson": "function",
    "title": "把一个函数的输出当作下一个输入",
    "example": "若 f(x)=x²，g(x)=x−1，则 f(g(3))=f(2)=4，而 g(f(3))=g(9)=8。顺序很重要。遇到分段函数，每次先看这次输入满足哪一段；遇到根式或分式，内外两层都要有意义。",
    "name": "分段与复合",
    "question": "x < 0 时 f(x)=x²−2，x ≥ 0 时 f(x)=1−3x。求 f(f(−2))。",
    "answer": "-5",
    "suffix": "",
    "hints": [
      "内层输入是负数，先用第一段。",
      "再看内层结果的符号，外层可能需要换一段。"
    ],
    "why": "f(−2)=4−2=2。于是 f(2)=1−6=−5。",
    "mistakes": {
      "2": "这只是内层的值，再判断一次该用哪段。"
    },
    "level": "进阶",
    "interval": false
  },
  {
    "id": "function-2",
    "lesson": "function",
    "title": "把一个函数的输出当作下一个输入",
    "example": "若 f(x)=x²，g(x)=x−1，则 f(g(3))=f(2)=4，而 g(f(3))=g(9)=8。顺序很重要。遇到分段函数，每次先看这次输入满足哪一段；遇到根式或分式，内外两层都要有意义。",
    "name": "复合定义域",
    "question": "设 f(t)=√(4−t)，g(x)=1/(x−1)。若限定 x ∈ [0,3]，求 f(g(x)) 的定义域。",
    "answer": "[0,1)∪[5/4,3]",
    "suffix": "",
    "hints": [
      "先排除 x=1，再看 1/(x−1) ≤ 4。",
      "分母为负时左边小于 0；为正时才可以直接同乘而不改变不等号方向。"
    ],
    "why": "x<1 时分式为负；x>1 时要求 1 ≤ 4(x−1)，即 x ≥ 5/4。与 [0,3] 取交集。",
    "mistakes": {},
    "level": "挑战",
    "interval": true
  },
  {
    "id": "graph-warm",
    "lesson": "graph",
    "title": "在折线上找值",
    "example": "这次横轴允许小数，两点之间用线段连接。若线段从 (0,1) 到 (4,7)，横向走 1 格，纵向就升 6/4 格。所以 x=2 时高度是 1+2×6/4=4。读 f(x−a) 时要先找到横坐标 x−a。",
    "name": "坐标与图像",
    "question": "账本上有一条记录 (□, 8)。横轴记袋数，方框里填几？",
    "answer": "4",
    "suffix": "袋",
    "hints": [
      "找到纵轴的 8，水平向右找到圆点，再向下读横轴。",
      "先横后纵，点 (x, f(x)) 记下一次对应。"
    ],
    "why": "纵轴的 8 是总条数。每袋 2 条，8 ÷ 2 = 4，点的坐标是 (4, 8)。",
    "mistakes": {
      "8": "你读到了纵坐标。沿这个点往下看，横坐标才是袋数。"
    },
    "level": "热身",
    "interval": false
  },
  {
    "id": "graph-0",
    "lesson": "graph",
    "title": "在折线上找值",
    "example": "这次横轴允许小数，两点之间用线段连接。若线段从 (0,1) 到 (4,7)，横向走 1 格，纵向就升 6/4 格。所以 x=2 时高度是 1+2×6/4=4。读 f(x−a) 时要先找到横坐标 x−a。",
    "name": "读图求差",
    "question": "看下图，求 f(2) − f(0)。",
    "answer": "-2",
    "suffix": "",
    "hints": [
      "先在横轴上找 2 与 0。",
      "分别读纵坐标，按题目顺序相减。"
    ],
    "why": "两点高度分别是 1 和 3，所以差为 −2。",
    "mistakes": {},
    "level": "基础",
    "interval": false
  },
  {
    "id": "graph-1",
    "lesson": "graph",
    "title": "在折线上找值",
    "example": "这次横轴允许小数，两点之间用线段连接。若线段从 (0,1) 到 (4,7)，横向走 1 格，纵向就升 6/4 格。所以 x=2 时高度是 1+2×6/4=4。读 f(x−a) 时要先找到横坐标 x−a。",
    "name": "折线与插值",
    "question": "看下图，求 f(−1) + f(3)。",
    "answer": "7/2",
    "suffix": "",
    "hints": [
      "两个输入分别在两段线段的中点。",
      "直线段中点的高度等于两个端点高度的平均数。"
    ],
    "why": "f(−1)=(−1+3)/2=1，f(3)=(1+4)/2=5/2，合计 7/2。",
    "mistakes": {},
    "level": "进阶",
    "interval": false
  },
  {
    "id": "graph-2",
    "lesson": "graph",
    "title": "在折线上找值",
    "example": "这次横轴允许小数，两点之间用线段连接。若线段从 (0,1) 到 (4,7)，横向走 1 格，纵向就升 6/4 格。所以 x=2 时高度是 1+2×6/4=4。读 f(x−a) 时要先找到横坐标 x−a。",
    "name": "平移与交点",
    "question": "下图给出 f 的完整图像。方程 f(x−1)=2 有三个实根，求三个根的和。",
    "answer": "37/6",
    "suffix": "",
    "hints": [
      "想象画出水平线 y=2。先找它与三条线段交点的横坐标。",
      "令 t=x−1，三段斜率分别为 2、−1、3/2。得到每个 t 后，别忘了各加 1。"
    ],
    "why": "t 分别为 −1/2、1、8/3，故 x 为 1/2、2、11/3，和是 37/6。",
    "mistakes": {},
    "level": "挑战",
    "interval": false
  },
  {
    "id": "rate-warm",
    "lesson": "rate",
    "title": "让两个输入越来越近",
    "example": "对 f(x)=x²，从 a 到 a+h 的平均变化率是 [f(a+h)−f(a)] / h。先限定 h ≠ 0，展开并约掉 h，得到 2a+h。让 h 越来越接近 0，这个比值趋近 2a，叫作 f 在 a 处的导数。若左右两边趋向不同的数，就不能说导数存在。",
    "name": "平均变化率",
    "question": "从 2 袋 4 条到 5 袋 10 条，平均每增加一袋，多几条鱼？",
    "answer": "2",
    "suffix": "条／袋",
    "hints": [
      "先用后来的数减原来的数。上面填多出的条数，下面填多出的袋数。",
      "平均变化率等于输出的变化量除以输入的变化量。"
    ],
    "why": "多出 10 − 4 = 6 条，也多了 5 − 2 = 3 袋。6 ÷ 3 = 2 条／袋。",
    "mistakes": {
      "3": "3 是袋数的变化量。把多出的条数除以这个数才是每袋的变化。",
      "6": "6 条是总共多出的数量。还要把这 6 条平分到多出的几袋里。",
      "0.5": "你可能把分子分母交换了。单位是条／袋，条数的变化量放在上面。"
    },
    "level": "热身",
    "interval": false
  },
  {
    "id": "rate-0",
    "lesson": "rate",
    "title": "让两个输入越来越近",
    "example": "对 f(x)=x²，从 a 到 a+h 的平均变化率是 [f(a+h)−f(a)] / h。先限定 h ≠ 0，展开并约掉 h，得到 2a+h。让 h 越来越接近 0，这个比值趋近 2a，叫作 f 在 a 处的导数。若左右两边趋向不同的数，就不能说导数存在。",
    "name": "非线性平均变化率",
    "question": "f(x)=x²−3x，求它在区间 [−1,3] 上的平均变化率。",
    "answer": "-1",
    "suffix": "",
    "hints": [
      "先算两个端点的函数值。",
      "用右端值减去左端值，再除以区间长度。"
    ],
    "why": "[f(3)−f(−1)] / 4 = (0−4) / 4 = −1。",
    "mistakes": {},
    "level": "基础",
    "interval": false
  },
  {
    "id": "rate-1",
    "lesson": "rate",
    "title": "让两个输入越来越近",
    "example": "对 f(x)=x²，从 a 到 a+h 的平均变化率是 [f(a+h)−f(a)] / h。先限定 h ≠ 0，展开并约掉 h，得到 2a+h。让 h 越来越接近 0，这个比值趋近 2a，叫作 f 在 a 处的导数。若左右两边趋向不同的数，就不能说导数存在。",
    "name": "有限差商",
    "question": "设 f(x)=1/x。从 2 到 2+h，取 h=1/2，求平均变化率。",
    "answer": "-1/5",
    "suffix": "",
    "hints": [
      "不能直接把函数值的差当作变化率。",
      "算出 1/(2+h) 后，减去 1/2，再除以 h。"
    ],
    "why": "(2/5−1/2) ÷ (1/2) = −1/5。",
    "mistakes": {
      "-0.1": "这是输出变化量，还要除以输入变化量。"
    },
    "level": "进阶",
    "interval": false
  },
  {
    "id": "rate-2",
    "lesson": "rate",
    "title": "让两个输入越来越近",
    "example": "对 f(x)=x²，从 a 到 a+h 的平均变化率是 [f(a+h)−f(a)] / h。先限定 h ≠ 0，展开并约掉 h，得到 2a+h。让 h 越来越接近 0，这个比值趋近 2a，叫作 f 在 a 处的导数。若左右两边趋向不同的数，就不能说导数存在。",
    "name": "从差商到导数",
    "question": "设 f(x)=1/x。求 h 趋于 0 时，[f(2+h)−f(2)] / h 的极限。",
    "answer": "-1/4",
    "suffix": "",
    "hints": [
      "直接代 0 会出现 0/0。先把分子通分。",
      "通分后分子里出现 −h。趁 h ≠ 0，先约去公因子，再看极限。"
    ],
    "why": "h ≠ 0 且 h 接近 0 时，差商为 −1/[2(2+h)]。让 h 趋于 0，得到 −1/4。",
    "mistakes": {},
    "level": "挑战",
    "interval": false
  },
  {
    "id": "cancel-0",
    "lesson": "cancel",
    "level": "跟练",
    "name": "平方差约分 · 1",
    "title": "极限 · 约分",
    "question": "lim (x→3)　(x² − 9) / (x − 3)",
    "answer": "6",
    "hints": [
      "9 是 3 的平方。",
      "极限看的是趋近点附近。原式在趋近点没有定义，不妨碍极限存在。"
    ],
    "why": "分子拆成 (x − 3)(x + 3)，约分后 x + 3 → 6。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "cancel-1",
    "lesson": "cancel",
    "level": "变式",
    "name": "平方差约分 · 2",
    "title": "极限 · 约分",
    "question": "lim (x→-2)　(x² − 4) / (x + 2)",
    "answer": "-4",
    "hints": [
      "这次约掉带加号的因子。",
      "极限看的是趋近点附近。原式在趋近点没有定义，不妨碍极限存在。"
    ],
    "why": "剩下 x − 2，代入 −2 得 −4。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "conjugate-0",
    "lesson": "conjugate",
    "level": "跟练",
    "name": "根式有理化 · 1",
    "title": "极限 · 根式",
    "question": "lim (x→0)　(√(4 + x) − 2) / (x)",
    "answer": "0.25",
    "hints": [
      "同乘 √(4 + x) + 2。",
      "分子分母必须同时乘；约分后别忘了新分母。"
    ],
    "why": "约分后为 1/(√(4 + x) + 2)，极限为 1/4。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "conjugate-1",
    "lesson": "conjugate",
    "level": "变式",
    "name": "根式有理化 · 2",
    "title": "极限 · 根式",
    "question": "lim (x→0)　(√(9 + 6x) − 3) / (x)",
    "answer": "1",
    "hints": [
      "有理化后分子是 6x。",
      "分子分母必须同时乘；约分后别忘了新分母。"
    ],
    "why": "约掉 x，剩 6/(√(9 + 6x) + 3)，趋于 6/6 = 1。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "sine-0",
    "lesson": "sine",
    "level": "跟练",
    "name": "正弦重要极限 · 1",
    "title": "极限 · 正弦",
    "question": "lim (x→0)　(sin(5x)) / (2x)",
    "answer": "2.5",
    "hints": [
      "先凑出 sin(5x)/(5x)。",
      "只在角度趋于 0 时使用这个重要极限。"
    ],
    "why": "原式 = (5/2) · sin(5x)/(5x)，极限为 5/2。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "sine-1",
    "lesson": "sine",
    "level": "变式",
    "name": "正弦重要极限 · 2",
    "title": "极限 · 正弦",
    "question": "lim (x→0)　(sin(2x)) / (sin(3x))",
    "answer": "2/3",
    "hints": [
      "分子和分母各配自己的角。",
      "只在角度趋于 0 时使用这个重要极限。"
    ],
    "why": "写成 [sin(2x)/(2x)] ÷ [sin(3x)/(3x)] × 2/3，极限为 2/3。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "power-0",
    "lesson": "power",
    "level": "跟练",
    "name": "幂函数求导 · 1",
    "title": "导数 · 幂函数",
    "question": "f(x) = 2x³ − 5x + 1，求 f′(2)",
    "answer": "19",
    "hints": [
      "先写 6x² − 5。",
      "问 f′(a) 就先求导再代数，不能先把 x 换成 a。"
    ],
    "why": "f′(2) = 6 × 4 − 5 = 19。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "power-1",
    "lesson": "power",
    "level": "变式",
    "name": "幂函数求导 · 2",
    "title": "导数 · 幂函数",
    "question": "f(x) = x⁴ + 2x²，求 f′(−1)",
    "answer": "-8",
    "hints": [
      "负数的奇次方仍是负数。",
      "问 f′(a) 就先求导再代数，不能先把 x 换成 a。"
    ],
    "why": "f′(x) = 4x³ + 4x，代入 −1 得 −8。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "chain-0",
    "lesson": "chain",
    "level": "跟练",
    "name": "链式法则 · 1",
    "title": "导数 · 复合函数",
    "question": "y = (3x − 1)²，求 y′(1)",
    "answer": "12",
    "hints": [
      "外层平方，内层导数是 3。",
      "内层导数不一定是常数。例如 (x² + 1)′ = 2x。"
    ],
    "why": "y′ = 2(3x − 1) × 3，代入 1 得 12。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "chain-1",
    "lesson": "chain",
    "level": "变式",
    "name": "链式法则 · 2",
    "title": "导数 · 复合函数",
    "question": "y = (x² + 1)³，求 y′(1)",
    "answer": "24",
    "hints": [
      "别漏乘 2x。",
      "内层导数不一定是常数。例如 (x² + 1)′ = 2x。"
    ],
    "why": "y′ = 3(x² + 1)² · 2x，代入 1 得 24。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "extrema-0",
    "lesson": "extrema",
    "level": "跟练",
    "name": "闭区间最值 · 1",
    "title": "应用 · 闭区间最值",
    "question": "f(x) = x² − 4x + 1，在 [0, 3] 上的最小值",
    "answer": "-3",
    "hints": [
      "令 2x − 4 = 0。",
      "最值是纵坐标 f(x)，不是取得最值时的 x。"
    ],
    "why": "比较 f(0) = 1、f(2) = −3、f(3) = −2，取 −3。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "extrema-1",
    "lesson": "extrema",
    "level": "变式",
    "name": "闭区间最值 · 2",
    "title": "应用 · 闭区间最值",
    "question": "f(x) = 4x − x²，在 [0, 5] 上的最大值",
    "answer": "4",
    "hints": [
      "比较端点和 x = 2。",
      "最值是纵坐标 f(x)，不是取得最值时的 x。"
    ],
    "why": "f(0) = 0、f(2) = 4、f(5) = −5，最大值 4。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "primitive-0",
    "lesson": "primitive",
    "level": "跟练",
    "name": "不定积分 · 1",
    "title": "积分 · 找原函数",
    "question": "∫ 8x³ dx = a x⁴ + C，求 a",
    "answer": "2",
    "hints": [
      "把 8 除以新指数。",
      "不定积分别漏 + C。遇到 1/x 要另用 ln|x| + C。"
    ],
    "why": "8 ÷ 4 = 2，求导验算 (2x⁴)′ = 8x³。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "primitive-1",
    "lesson": "primitive",
    "level": "变式",
    "name": "不定积分 · 2",
    "title": "积分 · 找原函数",
    "question": "F′(x) = 6x + 2，F(0) = 3，求 F(1)",
    "answer": "8",
    "hints": [
      "先求 F(x)，再用初值确定 C。",
      "不定积分别漏 + C。遇到 1/x 要另用 ln|x| + C。"
    ],
    "why": "F(x) = 3x² + 2x + C，F(0) = 3 所以 C = 3，F(1) = 8。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "newton-0",
    "lesson": "newton",
    "level": "跟练",
    "name": "定积分 · 1",
    "title": "积分 · 牛顿莱布尼茨",
    "question": "∫₀² (3x² + 1) dx",
    "answer": "10",
    "hints": [
      "原函数取 x³ + x。",
      "定积分可以是负数。求几何面积时，需要按正负分段处理。"
    ],
    "why": "(8 + 2) − 0 = 10。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  },
  {
    "id": "newton-1",
    "lesson": "newton",
    "level": "变式",
    "name": "定积分 · 2",
    "title": "积分 · 牛顿莱布尼茨",
    "question": "∫₋₂¹ 2x dx",
    "answer": "-3",
    "hints": [
      "下限 −2 代入 x² 后是正数。",
      "定积分可以是负数。求几何面积时，需要按正负分段处理。"
    ],
    "why": "1² − (−2)² = 1 − 4 = −3。",
    "suffix": "",
    "mistakes": {},
    "interval": false
  }
]};
