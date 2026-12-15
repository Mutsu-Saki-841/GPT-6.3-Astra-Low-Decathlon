import Mathlib.Analysis.Complex.Schwarz
import Mathlib.Analysis.Complex.AbsMax
import Mathlib.Topology.UniformSpace.LocallyUniformConvergence
import Mathlib.Tactic.LinearCombination
open Complex Filter Topology Metric Set
open scoped ComplexConjugate

set_option maxHeartbeats 800000
noncomputable section
private abbrev D := ball (0:ℂ) 1
private def q (x : ℂ) := 1-‖x‖^2
private def δ (x y : ℂ) := ‖x-y‖^2 / (q x*q y)
private def M (a x : ℂ) := (a-x)/(1-conj a*x)
private lemma inside {x : ℂ} : x ∈ D ↔ ‖x‖ < 1 := by simp [D,mem_ball]
private lemma qp {x : ℂ} (h : x ∈ D) : 0 < q x := by
  unfold q
  nlinarith [inside.mp h,norm_nonneg x]
private lemma den {a x : ℂ} (ha : a ∈ D) (hx : x ∈ D) : 1-conj a*x ≠ 0 := by
  have h : ‖conj a*x‖ < 1 := by
    rw [norm_mul,norm_conj]
    exact mul_lt_one_of_nonneg_of_lt_one_left (norm_nonneg _) (inside.mp ha) (inside.mp hx).le
  intro e
  rw [← sub_eq_zero.mp e,norm_one] at h
  exact lt_irrefl _ h
private lemma ident (a x : ℂ) : ‖1-conj a*x‖^2 = ‖a-x‖^2 + q a*q x := by
  simp only [q,Complex.sq_norm,Complex.normSq_apply,sub_re,sub_im,one_re,one_im,
    mul_re,mul_im,conj_re,conj_im]
  ring
private lemma maps {a : ℂ} (ha : a ∈ D) : MapsTo (M a) D D := by
  intro x hx
  rw [inside,M,norm_div,div_lt_one (norm_pos_iff.mpr (den ha hx))]
  nlinarith [ident a x,mul_pos (qp ha) (qp hx),norm_nonneg (1-conj a*x)]
private lemma diffM {a : ℂ} (ha : a ∈ D) : DifferentiableOn ℂ (M a) D := by
  unfold M
  apply DifferentiableOn.div
  · fun_prop
  · fun_prop
  exact fun _ => den ha
private lemma invM {a x : ℂ} (ha : a ∈ D) (hx : x ∈ D) : M a (M a x) = x := by
  rw [M,div_eq_iff (den ha (maps ha hx)),M]
  have := den ha hx
  apply mul_right_cancel₀ this
  simp only [sub_mul, mul_assoc,div_mul_cancel₀ _ this]
  ring
private lemma pick {f : ℂ → ℂ} (hf : DifferentiableOn ℂ f D) (hm : MapsTo f D D)
    {a x : ℂ} (ha : a ∈ D) (hx : x ∈ D) : δ (f a) (f x) ≤ δ a x := by
  have t := Complex.norm_le_norm_of_mapsTo_ball
    ((diffM (hm ha)).comp (hf.comp (diffM ha) (maps ha)) (hm.comp (maps ha)))
    (((maps (hm ha)).comp (hm.comp (maps ha))).mono_right ball_subset_closedBall)
    (by simp [M]) (inside.mp (maps ha hx))
  simp only [Function.comp_apply,invM ha hx] at t
  have b := pow_le_pow_left₀ (norm_nonneg _) t 2
  simp only [M,norm_div,div_pow] at b
  rw [div_le_div_iff₀ (pow_pos (norm_pos_iff.mpr (den (hm ha) (hm hx))) _)
    (pow_pos (norm_pos_iff.mpr (den ha hx)) _),ident,ident] at b
  rw [δ,δ,div_le_div_iff₀ (mul_pos (qp (hm ha)) (qp (hm hx))) (mul_pos (qp ha) (qp hx))]
  linarith

private lemma shrink {f : ℂ → ℂ} (hf : DifferentiableOn ℂ f D) (hm : MapsTo f D D)
    (r : ℝ) (hr : 0 ≤ r) (hr' : r < 1) :
    ∃ a ∈ D, (r:ℂ)*f a = a ∧ ∀ z ∈ D, ‖a-(r:ℂ)*f z‖^2 * q z ≤ ‖a-z‖^2 * q ((r:ℂ)*f z) := by
  let g := fun z => (r:ℂ)*f z
  let S := closedBall (0:ℂ) r
  have sub : S ⊆ D := closedBall_subset_ball hr'
  have gs : MapsTo g D S := by
    intro x hx
    simp only [g,S,mem_closedBall,dist_zero_right,norm_mul,Complex.norm_real,Real.norm_eq_abs,abs_of_nonneg hr]
    exact mul_le_of_le_one_right hr (inside.mp (hm hx)).le
  have gd := gs.mono_right sub
  have cg : ContinuousOn g D := continuousOn_const.mul hf.continuousOn
  have cd : ContinuousOn (fun x => δ x (g x)) S := by
    unfold δ q
    apply ContinuousOn.div
    · exact (continuousOn_id.sub (cg.mono sub)).norm.pow _
    · exact (continuousOn_const.sub (continuousOn_id.norm.pow _)).mul
        (continuousOn_const.sub ((cg.mono sub).norm.pow _))
    exact fun x hx => (mul_pos (qp (sub hx)) (qp (gd (sub hx)))).ne'
  have step (x y : ℂ) (hx : x ∈ D) (hy : y ∈ D) :
      δ (g x) (g y) ≤ r^2 * δ x y := by
    have aux (z) (hz : z ∈ D) : q (f z) ≤ q (g z) := by
      simp only [g,q,norm_mul,Complex.norm_real,Real.norm_eq_abs,abs_of_nonneg hr]
      exact sub_le_sub_left (pow_le_pow_left₀ (by positivity)
        (mul_le_of_le_one_left (norm_nonneg _) hr'.le) _) _
    apply le_trans _ (mul_le_mul_of_nonneg_left (pick hf hm hx hy) (sq_nonneg r))
    rw [δ,δ,show g x-g y = (r:ℂ)*(f x-f y) by simp [g,mul_sub],
      norm_mul,mul_pow,Complex.norm_real,Real.norm_eq_abs,abs_of_nonneg hr,← mul_div_assoc]
    exact div_le_div_of_nonneg_left (by positivity) (mul_pos (qp (hm hx)) (qp (hm hy)))
      (mul_le_mul (aux x hx) (aux y hy) (qp (hm hy)).le (qp (gd hx)).le)
  obtain ⟨a,ha,min⟩ := (isCompact_closedBall (0:ℂ) r).exists_isMinOn
    ⟨0,mem_closedBall_self hr⟩ cd
  have ad := sub ha
  have e : g a = a := by
    by_contra ne
    have pos : 0 < δ a (g a) := div_pos (pow_pos (norm_pos_iff.mpr (sub_ne_zero.mpr (Ne.symm ne))) _)
      (mul_pos (qp ad) (qp (gd ad)))
    exact (min (gs ad)).not_gt ((step a (g a) ad (gd ad)).trans_lt
      (mul_lt_of_lt_one_left pos (by nlinarith)))
  refine ⟨a,ad,e,fun z hz => ?_⟩
  have t := (step a z ad hz).trans (mul_le_of_le_one_left
    (div_nonneg (sq_nonneg _) (mul_pos (qp ad) (qp hz)).le) (by nlinarith : r^2 ≤ 1))
  rw [e,δ,δ,div_le_div_iff₀ (mul_pos (qp ad) (qp (gd hz))) (mul_pos (qp ad) (qp hz))] at t
  apply le_of_mul_le_mul_left _ (qp ad)
  change q a * (‖a-g z‖^2*q z) ≤ q a * (‖a-z‖^2*q (g z))
  linarith only [t]

private lemma wolff {f : ℂ → ℂ} (hf : DifferentiableOn ℂ f D) (hm : MapsTo f D D)
    (fix : ∀ z ∈ D, f z ≠ z) :
    ∃ w : ℂ, ‖w‖ = 1 ∧ ∀ z ∈ D, ‖w-f z‖^2*q z ≤ ‖w-z‖^2*q (f z) := by
  let r := fun n : ℕ => 1 - 1/((n:ℝ)+1)
  have rt : Tendsto r atTop (𝓝 1) := by
    simpa [r] using (tendsto_const_nhds (x := (1:ℝ))).sub tendsto_one_div_add_atTop_nhds_zero_nat
  choose a ha ea ba using fun n => shrink hf hm (r n)
    (by unfold r; exact sub_nonneg.mpr (div_le_self (by norm_num) (by simp)))
    (by unfold r; exact sub_lt_self _ (by positivity))
  obtain ⟨w,hw,φ,mono,lim⟩ := (isCompact_closedBall (0:ℂ) 1).tendsto_subseq
    (fun n => ball_subset_closedBall (ha n))
  have t := (rt.comp mono.tendsto_atTop).ofReal
  have we : ‖w‖ = 1 := by
    have le : ‖w‖ ≤ 1 := by simpa [mem_closedBall] using hw
    by_contra ne
    have wd := inside.mpr (le.lt_of_ne ne)
    have l := t.mul ((hf.continuousOn.continuousAt (isOpen_ball.mem_nhds wd)).tendsto.comp lim)
    apply fix w wd
    have e := tendsto_nhds_unique (l.congr (f₂ := a ∘ φ) (fun n => ea (φ n))) lim
    simpa using e
  refine ⟨w,we,fun z hz => ?_⟩
  have p := t.mul (tendsto_const_nhds (x := f z))
  simp only [ofReal_one,one_mul] at p
  exact le_of_tendsto_of_tendsto ((lim.sub p).norm.pow 2 |>.mul tendsto_const_nhds)
    (((lim.sub_const z).norm.pow 2).mul (tendsto_const_nhds.sub (p.norm.pow 2)))
    (Eventually.of_forall fun n => ba (φ n) z hz)

private lemma orbit {f : ℂ → ℂ} (hf : DifferentiableOn ℂ f D) (hm : MapsTo f D D)
    (fix : ∀ z ∈ D, f z ≠ z) {w : ℂ} (hw : ‖w‖ = 1)
    (bound : ∀ z ∈ D, ‖w-f z‖^2*q z ≤ ‖w-z‖^2*q (f z)) :
    Tendsto (fun n : ℕ => f^[n] 0) atTop (𝓝 w) := by
  let a := fun n : ℕ => f^[n] 0
  have ad (n) : a n ∈ D := hm.iterate n (mem_ball_self (by norm_num))
  have step (n) : a (n+1) = f (a n) := Function.iterate_succ_apply' .. 
  have nz (z) (hz : z ∈ D) : w-z ≠ 0 := sub_ne_zero.mpr (fun e => by
    have := inside.mp hz; rw [← e,hw] at this; exact lt_irrefl _ this)
  let g := fun z => (w+z)/(w-z)
  have dg : DifferentiableOn ℂ g D := by
    unfold g
    apply DifferentiableOn.div
    · fun_prop
    · fun_prop
    exact nz
  have re (z) : (g z).re = q z / ‖w-z‖^2 := by
    have e : w.re*w.re+w.im*w.im = 1 := by
      rw [← normSq_apply,← Complex.sq_norm,hw,one_pow]
    simp only [g,div_re,← add_div,add_re,add_im,sub_re,sub_im,q,Complex.sq_norm]
    congr 1
    rw [normSq_apply]
    linarith
  have inc (z) (hz : z ∈ D) : (g z).re ≤ (g (f z)).re := by
    rw [re,re,div_le_div_iff₀ (pow_pos (norm_pos_iff.mpr (nz _ hz)) _)
      (pow_pos (norm_pos_iff.mpr (nz _ (hm hz))) _)]
    linarith only [bound z hz]
  have mono : Monotone (fun n => (g (a n)).re) :=
    monotone_nat_of_le_succ (fun n => by simp only [step]; exact inc _ (ad n))
  apply (isCompact_closedBall (0:ℂ) 1).tendsto_nhds_of_unique_mapClusterPt
    (Eventually.of_forall fun n => ball_subset_closedBall (ad n))
  intro c hc cl
  obtain ⟨φ,hφ,lim⟩ := cl.tendsto_subseq
  change Tendsto (a ∘ φ) atTop (𝓝 c) at lim
  have le : ‖c‖ ≤ 1 := by simpa [mem_closedBall] using hc
  rcases le.eq_or_lt with e|lt
  · have bd (n) : ‖w-a n‖^2 ≤ q (a n) := by
      have t : (g (a 0)).re ≤ (g (a n)).re := mono (Nat.zero_le _)
      rw [re,re,le_div_iff₀ (pow_pos (norm_pos_iff.mpr (nz _ (ad n))) _)] at t
      simpa [show a 0 = 0 from rfl,q,hw] using t
    have t := le_of_tendsto_of_tendsto ((tendsto_const_nhds.sub lim).norm.pow 2)
      (tendsto_const_nhds.sub (lim.norm.pow 2)) (Eventually.of_forall fun n => bd (φ n))
    rw [e] at t
    exact (sub_eq_zero.mp (norm_eq_zero.mp (by nlinarith : ‖w-c‖ = 0))).symm
  have cd := inside.mpr lt
  have gl := (dg.continuousOn.continuousAt (isOpen_ball.mem_nhds cd)).tendsto.comp lim
  have fl := (hf.continuousOn.continuousAt (isOpen_ball.mem_nhds cd)).tendsto.comp lim
  have gl' := (dg.continuousOn.continuousAt (isOpen_ball.mem_nhds (hm cd))).tendsto.comp fl
  have eq : (g (f c)).re = (g c).re := by
    apply le_antisymm _ (inc c cd)
    apply le_of_tendsto (Complex.continuous_re.continuousAt.tendsto.comp gl')
    apply Eventually.of_forall
    intro n
    apply ge_of_tendsto (Complex.continuous_re.continuousAt.tendsto.comp gl)
    filter_upwards [hφ.tendsto_atTop.eventually (eventually_ge_atTop (φ n+1))] with m hm'
    have t : (g (a (φ n+1))).re ≤ (g (a (φ m))).re := mono hm'
    rw [step] at t
    exact t
  let h := fun z => g (f z) - g z
  have dh : DifferentiableOn ℂ h D := (dg.comp hf hm).sub dg
  let j := fun z => 1 + (h z - h c)
  have bj (z) (hz : z ∈ D) : 1 ≤ ‖j z‖ := by
    apply le_trans _ (Complex.re_le_norm _)
    simp only [j,h,add_re,sub_re,one_re]
    linarith [inc z hz]
  have dj : DifferentiableOn ℂ (fun z => (j z)⁻¹) D := by
    have d : DifferentiableOn ℂ j D := by unfold j; fun_prop
    exact d.inv fun z hz => norm_pos_iff.mp (lt_of_lt_of_le zero_lt_one (bj z hz))
  have const := Complex.eqOn_of_isPreconnected_of_isMaxOn_norm
    (convex_ball (0:ℂ) 1).isPreconnected isOpen_ball dj cd (by
      intro z hz
      simp only [Function.comp_apply,norm_inv,show j c = 1 by simp [j],norm_one,inv_one]
      exact inv_le_one_of_one_le₀ (bj z hz))
  have form (n : ℕ) : g (a n) = g 0 + (n:ℂ)*h c := by
    induction n with
    | zero => simp [a]
    | succ n ih =>
      have l : (j (a n))⁻¹ = (j c)⁻¹ := const (ad n)
      have b : h (a n) = h c := by simpa [j,sub_eq_zero] using inv_injective l
      unfold h at b
      rw [step, Nat.cast_succ]
      linear_combination b + ih
  have tl := (tendsto_one_div_add_atTop_nhds_zero_nat (𝕜 := ℝ)).comp hφ.tendsto_atTop
  have v := (gl.sub_const (g 0)).mul tl.ofReal
  have vv : Tendsto (fun n => (g (a (φ n))-g 0) * ((φ n : ℂ)+1)⁻¹) atTop (𝓝 0) := by
    simpa [Function.comp_def] using v
  have uu : Tendsto (fun n => h c * (1-((φ n : ℂ)+1)⁻¹)) atTop (𝓝 (h c)) := by
    simpa [Function.comp_def] using (tendsto_const_nhds (x := h c)).mul
      ((tendsto_const_nhds (x := (1:ℂ))).sub tl.ofReal)
  have zero : h c = 0 := tendsto_nhds_unique uu (vv.congr (by
    intro n
    rw [form]
    have np : (φ n : ℂ)+1 ≠ 0 := by exact_mod_cast (show φ n+1 ≠ 0 by omega)
    field_simp
    ring))
  have eqg := sub_eq_zero.mp zero
  unfold g at eqg
  have ep := (div_eq_div_iff (nz _ (hm cd)) (nz _ cd)).mp eqg
  exfalso
  apply fix c cd
  apply mul_left_cancel₀ (show (2:ℂ)*w ≠ 0 by simp [show w ≠ 0 from norm_ne_zero_iff.mp (by simp [hw])])
  linear_combination ep

theorem problem7 (f : ℂ → ℂ)
    (hf : DifferentiableOn ℂ f (Metric.ball 0 1))
    (hm : Set.MapsTo f (Metric.ball 0 1) (Metric.ball 0 1))
    (hfix : ∀ z ∈ Metric.ball (0 : ℂ) 1, f z ≠ z) :
    ∃ w : ℂ, ‖w‖ = 1 ∧
      TendstoLocallyUniformlyOn (fun n : ℕ => f^[n]) (fun _ => w)
        Filter.atTop (Metric.ball 0 1) := by
  obtain ⟨w,hw,b⟩ := wolff hf hm hfix
  have lim := orbit hf hm hfix hw b
  refine ⟨w,hw,isOpen_ball.tendstoLocallyUniformlyOn_iff_forall_tendsto.mpr ?_⟩
  intro x hx
  let l := (atTop : Filter ℕ) ×ˢ 𝓝 x
  let a := fun p : ℕ × ℂ => f^[p.1] 0
  let y := fun p : ℕ × ℂ => f^[p.1] p.2
  have la : Tendsto a l (𝓝 w) := lim.comp tendsto_fst
  have lx : Tendsto (fun p : ℕ × ℂ => p.2) l (𝓝 x) := tendsto_snd
  have z : (0:ℂ) ∈ D := mem_ball_self (by norm_num)
  have piter (n : ℕ) (v : ℂ) (hv : v ∈ D) :
      δ (f^[n] 0) (f^[n] v) ≤ δ 0 v := by
    induction n with
    | zero => exact le_rfl
    | succ n ih =>
      rw [Function.iterate_succ_apply',Function.iterate_succ_apply']
      exact (pick hf hm (hm.iterate n z) (hm.iterate n hv)).trans ih
  have bd : ∀ᶠ p in l, ‖a p-y p‖^2 ≤ δ 0 p.2 * q (a p) := by
    filter_upwards [lx.eventually (isOpen_ball.eventually_mem hx)] with p hp
    have t := piter p.1 p.2 hp
    rw [δ,div_le_iff₀ (mul_pos (qp (hm.iterate _ z)) (qp (hm.iterate _ hp))),← mul_assoc] at t
    exact t.trans (mul_le_of_le_one_right
      (mul_nonneg (div_nonneg (sq_nonneg _) (mul_pos (qp z) (qp hp)).le) (qp (hm.iterate _ z)).le)
      (sub_le_self _ (sq_nonneg _)))
  have dl : Tendsto (fun p => δ 0 p.2) l (𝓝 (δ 0 x)) :=
    ((tendsto_const_nhds.sub lx).norm.pow 2).div
      (tendsto_const_nhds.mul (tendsto_const_nhds.sub (lx.norm.pow 2))) (mul_pos (qp z) (qp hx)).ne'
  have ql : Tendsto (fun p => q (a p)) l (𝓝 0) := by
    simpa [q,hw] using (tendsto_const_nhds (x := (1:ℝ))).sub (la.norm.pow 2)
  have sl := tendsto_of_tendsto_of_tendsto_of_le_of_le' tendsto_const_nhds
    (by simpa using dl.mul ql : Tendsto (fun p => δ 0 p.2 * q (a p)) l (𝓝 0))
    (Eventually.of_forall fun p => sq_nonneg ‖a p-y p‖) bd
  have nl : Tendsto (fun p => ‖a p-y p‖) l (𝓝 0) := by
    simpa [Real.sqrt_sq (norm_nonneg _)] using sl.sqrt
  have yl : Tendsto y l (𝓝 w) := by
    have tl : Tendsto (fun p => a p-y p) l (𝓝 0) := tendsto_zero_iff_norm_tendsto_zero.mpr nl
    simpa using la.sub tl
  rw [Metric.uniformity_eq_comap_nhds_zero,tendsto_comap_iff]
  simpa [Function.comp_def,y,l] using (tendsto_const_nhds (x := w)).dist yl

#print axioms problem7

#print axioms problem7
#check @problem7
