const katex = require("katex");

function equation(tex, result = false) {
  return {
    mathml: katex.renderToString(tex, {
      displayMode: true,
      output: "mathml",
      strict: "error"
    }),
    result
  };
}

const text = (text) => ({ text });
const math = (strings) => equation(String.raw(strings));
const answer = (strings) => equation(String.raw(strings), true);

module.exports = {
  31: [
    text("（A）对中间体 B、C 作稳态近似。"),
    math`\frac{\mathrm{d}[B]}{\mathrm{d}t}\simeq0,\qquad \frac{\mathrm{d}[C]}{\mathrm{d}t}\simeq0`,
    math`k_1[A]\simeq(k_{-1}+k_2[A])[B]`,
    math`k_2[A][B]\simeq k_3[C]`,
    answer`\frac{\mathrm{d}[P]}{\mathrm{d}t}=k_3[C]\simeq\frac{k_1k_2[A]^2}{k_{-1}+k_2[A]}`,
    text("（B）当 k₋₁ 远大于 k₂[A] 时，反应表现为二级。"),
    answer`\frac{\mathrm{d}[P]}{\mathrm{d}t}\simeq\frac{k_1k_2}{k_{-1}}[A]^2`
  ],
  32: [
    text("两反应物初浓度相等，c₀ = 0.010 mol·dm⁻³，反应时间为 600 s。"),
    math`r=k[\mathrm{OH^-}][\mathrm{CH_3COOC_2H_5}]`,
    math`k=\frac{\alpha}{tc_0(1-\alpha)}`,
    text("（1）分别代入转化率 0.39 和 0.55。速率常数单位为 dm³·mol⁻¹·s⁻¹。"),
    answer`k_{298}=0.107,\qquad k_{308}=0.204`,
    text("（2）用 Arrhenius 式求活化能，再外推至 288 K。"),
    math`\ln\frac{k_2}{k_1}=\frac{E_a}{R}\left(\frac{1}{T_1}-\frac{1}{T_2}\right)`,
    math`E_a=49.4\,\mathrm{kJ\,mol^{-1}}`,
    math`k_{288}=0.0533\,\mathrm{dm^3\,mol^{-1}\,s^{-1}}`,
    answer`\alpha=\frac{kc_0t}{1+kc_0t}=24.2\%`,
    text("（3）外推至 293 K，再求半衰期。"),
    math`k_{293}=0.0758\,\mathrm{dm^3\,mol^{-1}\,s^{-1}}`,
    answer`t_{1/2}=\frac{1}{kc_0}=1.32\times10^3\,\mathrm{s}\simeq22.0\,\mathrm{min}`
  ],
  33: [
    text("（1）电极反应和总反应"),
    text("负极"),
    math`\mathrm{Cu(s)\to Cu^{2+}+2e^-}`,
    text("正极"),
    math`\mathrm{2AgAc(s)+2e^-\to 2Ag(s)+2Ac^-}`,
    answer`\begin{gathered}
      \mathrm{Cu(s)+2AgAc(s)}\\
      \mathrm{\to Cu^{2+}+2Ag(s)+2Ac^-}
    \end{gathered}`,
    text("（2）298 K 下转移 2 mol 电子"),
    answer`\Delta_\mathrm{r}G_\mathrm{m}=-2FE=-71.8\,\mathrm{kJ\,mol^{-1}}`,
    math`\begin{aligned}
      \frac{\mathrm{d}E}{\mathrm{d}T}&=\frac{0.374-0.372}{10}\\
      &=2.00\times10^{-4}\,\mathrm{V\,K^{-1}}
    \end{aligned}`,
    answer`\Delta_\mathrm{r}S_\mathrm{m}=2F\frac{\mathrm{d}E}{\mathrm{d}T}=38.6\,\mathrm{J\,mol^{-1}\,K^{-1}}`,
    math`\Delta_\mathrm{r}H_\mathrm{m}=\Delta_\mathrm{r}G_\mathrm{m}+T\Delta_\mathrm{r}S_\mathrm{m}`,
    answer`\Delta_\mathrm{r}H_\mathrm{m}=-60.3\,\mathrm{kJ\,mol^{-1}}`,
    text("（3）先由铜极电势求银极电势，再求 Ag⁺ 的活度。"),
    math`E_-=0.337+\frac{RT}{2F}\ln 0.10=0.3074\,\mathrm{V}`,
    math`E_+=0.372+E_-=0.6794\,\mathrm{V}`,
    math`E_+=0.799+\frac{RT}{F}\ln a(\mathrm{Ag^+})`,
    math`a(\mathrm{Ag^+})=9.50\times10^{-3},\qquad a(\mathrm{Ac^-})=0.20`,
    answer`K_{\mathrm{sp}}=a(\mathrm{Ag^+})a(\mathrm{Ac^-})=1.90\times10^{-3}`
  ],
  34: [
    text("按 Nernst 式计算各金属的起始析出电势。"),
    math`E=E^\circ+\frac{RT}{zF}\ln a`,
    math`E_\mathrm{Ag}=0.722\,\mathrm{V},\qquad E_\mathrm{Ni}=-0.280\,\mathrm{V}`,
    math`E_\mathrm{Cd}=-0.492\,\mathrm{V},\qquad E_\mathrm{Fe}=-0.499\,\mathrm{V}`,
    math`E_{\mathrm{H_2,eq}}=\frac{RT}{F}\ln 10^{-3}=-0.1774\,\mathrm{V}`,
    text("Ag 表面扣除 0.20 V 超电势，Ni 表面扣除 0.24 V。"),
    math`\begin{aligned}
      E_{\mathrm{H_2/Ag}}&=-0.3774\,\mathrm{V}\\
      E_{\mathrm{H_2/Ni}}&=-0.4174\,\mathrm{V}
    \end{aligned}`,
    text("Ni 先于 Ag 表面析氢而沉积，随后 H₂ 在 Ni 表面先于 Cd 析出。"),
    answer`\mathrm{Ag\to Ni\to H_2\to Cd\to Fe}`
  ],
  35: [
    text("（1）总反应转移 2 mol 电子。"),
    math`\mathrm{Pb(s)+S_2O_8^{2-}\to PbSO_4(s)+SO_4^{2-}}`,
    text("（2）按题意取硫酸根的活度为 0.131。"),
    math`Q=\frac{a(\mathrm{SO_4^{2-}})}{a(\mathrm{S_2O_8^{2-}})}=0.131`,
    answer`E=2.401-\frac{RT}{2F}\ln 0.131=2.427\,\mathrm{V}`,
    text("（3）视 Q 在 25 ℃ 附近为常数。"),
    math`\Delta_\mathrm{r}S_\mathrm{m}^\circ=147.28+17.15-64.89-146.44`,
    math`\Delta_\mathrm{r}S_\mathrm{m}^\circ=-46.90\,\mathrm{J\,mol^{-1}\,K^{-1}}`,
    math`\begin{aligned}
      \Delta_\mathrm{r}S_\mathrm{m}&=\Delta_\mathrm{r}S_\mathrm{m}^\circ-R\ln Q\\
      &=-30.00\,\mathrm{J\,mol^{-1}\,K^{-1}}
    \end{aligned}`,
    answer`q_{\mathrm{rev}}=T\Delta_\mathrm{r}S_\mathrm{m}=-8.94\,\mathrm{kJ\,mol^{-1}}`,
    text("（4）温度系数"),
    answer`\begin{aligned}
      \left(\frac{\partial E}{\partial T}\right)_p&=\frac{\Delta_\mathrm{r}S_\mathrm{m}}{2F}\\
      &=-1.55\times10^{-4}\,\mathrm{V\,K^{-1}}
    \end{aligned}`
  ],
  36: [
    text("（1）半衰期与初始压力成反比，故为二级反应。"),
    text("（2）恒温恒容，以反应计量归一后的速率定义 kₚ。"),
    math`-\frac12\frac{\mathrm{d}p}{\mathrm{d}t}=k_p p^2,\qquad k_p=\frac{1}{2p_0t_{1/2}}`,
    answer`k_{p,970}=8.34\times10^{-6}\,\mathrm{kPa^{-1}\,s^{-1}}`,
    answer`k_{p,1030}=4.91\times10^{-5}\,\mathrm{kPa^{-1}\,s^{-1}}`,
    text("若按 N₂O 消耗速率定义常数，则分别为 1.67×10⁻⁵ 和 9.83×10⁻⁵ kPa⁻¹·s⁻¹。"),
    text("（3）由 Arrhenius 式求活化能。"),
    answer`\begin{aligned}
      E_a&=\frac{R\ln(k_{p,1030}/k_{p,970})}{1/970-1/1030}\\
      &=245.5\,\mathrm{kJ\,mol^{-1}}
    \end{aligned}`,
    text("（4）由 2N₂O → 2N₂ + O₂，先将总压换成 N₂O 分压。"),
    math`p=53.3-2(64.0-53.3)=31.9\,\mathrm{kPa}`,
    answer`t=\frac{1/p-1/p_0}{2k_p}=128\,\mathrm{s}`
  ],
  37: [
    text("（1）比较起始析出电势。"),
    math`\begin{aligned}
      E_\mathrm{Cd}&=-0.403+\frac{RT}{2F}\ln 0.10\\
      &=-0.433\,\mathrm{V}\\
      E_\mathrm{Zn}&=-0.763+\frac{RT}{2F}\ln 0.10\\
      &=-0.793\,\mathrm{V}
    \end{aligned}`,
    text("Cd 的析出电势较正，先析出。"),
    text("（2）Zn 开始析出时，令 Cd 和 Zn 的析出电势相等。"),
    math`a(\mathrm{Cd^{2+}})=0.10\exp\left(\frac{-0.360\times 2F}{RT}\right)`,
    answer`m(\mathrm{Cd^{2+}})=6.7\times10^{-14}\,\mathrm{mol\,kg^{-1}}`,
    text("（3）pH = 7 时，H₂ 平衡电势为 −0.414 V。扣除超电势后，"),
    math`\begin{aligned}
      E_{\mathrm{H_2/Cd}}&=-0.894\,\mathrm{V}\\
      E_{\mathrm{H_2/Zn}}&=-1.114\,\mathrm{V}
    \end{aligned}`,
    text("两者均比 Zn 的起始析出电势更负，析氢不影响分离。")
  ],
  38: [
    text("（1）酸碱中和电池"),
    math`\begin{gathered}
      \mathrm{Pt(s)|H_2(g)|NaOH(aq)}\\
      \mathrm{\parallel HCl(aq)|H_2(g)|Pt(s)}
    \end{gathered}`,
    text("负极"),
    math`\mathrm{H_2+2OH^-\to 2H_2O+2e^-}`,
    text("正极"),
    math`\mathrm{2H^++2e^-\to H_2}`,
    text("两式相加后除以 2。"),
    answer`\mathrm{H^++OH^-\to H_2O}`,
    text("（2）Pb–HgO 电池"),
    math`\mathrm{Pb(s)|PbO(s)|KOH(aq)|HgO(s)|Hg(l)}`,
    text("负极"),
    math`\mathrm{Pb+2OH^-\to PbO+H_2O+2e^-}`,
    text("正极"),
    math`\mathrm{HgO+H_2O+2e^-\to Hg+2OH^-}`,
    answer`\mathrm{Pb+HgO\to PbO+Hg}`
  ],
  39: [
    text("由 ΔG° = −nFE°，将两步单电子还原的 ΔG° 相加。"),
    math`\begin{gathered}
      2E^\circ(\mathrm{Cu^{2+}/Cu})\\
      =E^\circ(\mathrm{Cu^{2+}/Cu^+})+E^\circ(\mathrm{Cu^+/Cu})
    \end{gathered}`,
    answer`\begin{aligned}
      E^\circ(\mathrm{Cu^{2+}/Cu^+})&=2(0.337)-0.521\\
      &=0.153\,\mathrm{V}
    \end{aligned}`
  ],
  40: [
    text("对 A → B、B → 2C、2C → B 和 A → D 分别应用质量作用定律。"),
    answer`\begin{aligned}
      \frac{\mathrm{d}[A]}{\mathrm{d}t}&=-(k_1+k_4)[A]\\
      \frac{\mathrm{d}[B]}{\mathrm{d}t}&=k_1[A]-k_2[B]+k_3[C]^2\\
      \frac{\mathrm{d}[C]}{\mathrm{d}t}&=2k_2[B]-2k_3[C]^2\\
      \frac{\mathrm{d}[D]}{\mathrm{d}t}&=k_4[A]
    \end{aligned}`
  ],
  41: [
    text("各离子的质量摩尔浓度，单位为 mol·kg⁻¹。"),
    math`m_{\mathrm{Na^+}}=0.10,\qquad m_{\mathrm{Mg^{2+}}}=0.20`,
    math`m_{\mathrm{Cl^-}}=0.10+2(0.20)=0.50`,
    math`\begin{aligned}
      I&=\frac12\sum_i m_i z_i^2\\
      &=\frac12(0.10+4\times0.20+0.50)
    \end{aligned}`,
    answer`I=0.70\,\mathrm{mol\,kg^{-1}}`
  ],
  42: [
    math`\mathrm{Al_2(SO_4)_3\to 2Al^{3+}+3SO_4^{2-}}`,
    text("取标准质量摩尔浓度 m° = 1 mol·kg⁻¹。"),
    math`m_\pm=[(2m)^2(3m)^3]^{1/5}=108^{1/5}m`,
    answer`a_\pm=\frac{\gamma_\pm m_\pm}{m^\circ}=108^{1/5}\gamma_\pm\frac{m}{m^\circ}`,
    math`a\{\mathrm{Al_2(SO_4)_3}\}=a_{\mathrm{Al^{3+}}}^{2}a_{\mathrm{SO_4^{2-}}}^{3}`,
    answer`a\{\mathrm{Al_2(SO_4)_3}\}=a_\pm^5=108\left(\gamma_\pm\frac{m}{m^\circ}\right)^5`
  ]
};
