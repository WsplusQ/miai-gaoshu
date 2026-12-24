export const signalPanels:Record<string,[string,string,Record<string,string>]> = {
 S25:['F(x) = kx　·　W = ∫₀ᵇ F(x) dx','force work box',{k:'劲度 k (N/m)',b:'位移 b (m)'}],
 S26:['y′ = y − x　·　y(0) = c','value slope',{c:'初值 c',x:'位置 x'}],
 S27:['y″ + 2by′ + y = 0　·　y(0) = 1，y′(0) = 0','position velocity energy',{b:'阻尼 b',t:'时间 t'}],
 S28:['F = (ax, ay, az)　·　x² + y² + z² = r²','flux divergence volume normal',{r:'半径 r',a:'场强系数 a'}],
 S29:['Sₙ(x) = 1 + x + ⋯ + xⁿ⁻¹','term sum radius limit',{x:'位置 x',n:'项数 n'}],
 S30:['x = πu　·　Fₙ = (4/π) ∑ sin(kx)/k，k = 1, 3, …, 2n−1','sum target error',{n:'谐波数 n',u:'位置 u'}]
}
export const signalFields={
 force:'末力 F (N)',work:'做功 W (J)',box:'末力 × 位移 (J)',value:'函数值 y',slope:'斜率 y′',
 position:'位置 y',velocity:'速度 y′',energy:'能量 (y²+y′²)/2',flux:'向外通量',divergence:'散度',
 volume:'球体积',normal:'法向分量',radius:'收敛半径',target:'目标值 g(u)',limit:'级数的和',term:'第 n 项'
}
