export const panels:Record<string,[string,string,Record<string,string>]>={
 S13:['0 ≤ y ≤ x ≤ h　·　绕 x 轴旋转','volume radius full',{deg:'扫角 °',h:'锥高 h'}],
 S14:['a = (2, 0, 0)　·　b = (3cos θ, 3sin θ, 0)','dot crossZ area',{deg:'有向角 °'}],
 S15:['z = ax + c　·　在 (1, 0) 处量高度','height distance nx ny nz',{a:'斜率 a',c:'截距 c'}],
 S16:['x² + y² + z² = 4　·　z = h','radius area',{h:'高度 h'}],
 S17:['z = x² + 2xy　·　基点 (a, 1)','value dx dy slope',{axis:'切向',a:'位置 a'}],
 S18:['z = 4 − x² − y²　·　从 (a, 0) 出发','height gx gy direction maxRate',{deg:'方向角 °',a:'位置 a'}],
 S19:['z = x² + by²　·　沿两轴走 t','alongX alongY det',{b:'系数 b',t:'距离 t'}],
 S20:['z = x² + y²　·　单位正方形','count sum exact error',{n:'等分 n',pick:'取样'}],
 S21:['x² ≤ y ≤ x　·　0 ≤ x ≤ 1','lo hi width area',{axis:'外层变量',a:'切片 a'}],
 S22:['内半径 r　·　径向宽度 Δr　·　张角 θ','exact approx error',{r:'半径 r',dr:'宽度 Δr',deg:'张角 °'}],
 S23:['F = (0, x)　·　沿 y = xᵏ 积分','work startX endX',{k:'次数 k',reverse:'方向'}],
 S24:['∮ (−y dx + x dy)　·　x² + y² = r²','line curl area signedArea',{r:'半径 r',sign:'定向'}]
}
export const fields:Record<string,string>={
 volume:'扫过体积',radius:'半径',full:'整锥体积',dot:'数量积',crossZ:'叉积 z 分量',area:'面积',
 height:'高度',distance:'垂直距离',nx:'法向量 x',ny:'法向量 y',nz:'法向量 z',dx:'∂z/∂x',dy:'∂z/∂y',slope:'所选偏导',
 gx:'梯度 x',gy:'梯度 y',direction:'方向导数',maxRate:'最大上升率',alongX:'沿 x 增量',alongY:'沿 y 增量',det:'黑塞行列式',
 count:'格子数',sum:'体积和',exact:'精确值',lo:'内层下限',hi:'内层上限',width:'切片宽度',approx:'一阶近似',
 work:'功',startX:'起点 x',endX:'终点 x',line:'线积分',curl:'旋度',signedArea:'有向面积'
}
export function option(key:string,v:number|string|boolean){
 if(key==='reverse')return v?'反向':'正向'
 if(key==='sign')return v===1?'逆时针':'顺时针'
 if(key==='pick')return v==='left'?'左下角':'中心'
 return String(v).replace('-','−')
}
