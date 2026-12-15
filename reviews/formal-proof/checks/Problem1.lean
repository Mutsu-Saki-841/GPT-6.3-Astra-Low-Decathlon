import Mathlib.MeasureTheory.Integral.IntervalIntegral.FundThmCalculus
import Mathlib.Analysis.Calculus.LocalExtr.Basic
import Mathlib.Analysis.Calculus.ContDiff.Deriv
import Mathlib.Tactic.Linarith
open Set intervalIntegral

private lemma bound (u : ℝ → ℝ) (hu : ContDiff ℝ 2 u) (a b : ℝ) (h : a < b)
    (hn : u b - u a ≠ 0) (hz : deriv u a = 0 ∨ deriv u b = 0) :
    |u b - u a| < (b-a) * ∫ x in a..b, |deriv (deriv u) x| := by
  have hd : ContDiff ℝ 1 (deriv u) := hu.deriv' (n := 1)
  have hc := hd.continuous_deriv le_rfl
  obtain ⟨c,cc,cm⟩ := isCompact_Icc.exists_isMaxOn (nonempty_Icc.mpr h.le)
    hd.continuous.abs.continuousOn
  have e := integral_deriv_eq_sub (a := a) (b := b)
    (fun x _ => hu.differentiable (by norm_num) x) (hd.continuous.intervalIntegrable a b)
  have l := abs_integral_le_integral_abs (μ := MeasureTheory.volume) (f := deriv u) h.le
  rw [e] at l
  have m : ∀ x ∈ Ioc a b, |deriv u x| ≤ |deriv u c| :=
    fun _ hx => cm (Ioc_subset_Icc_self hx)
  have pos : 0 < |deriv u c| := by
    by_contra! hh
    have t := integral_mono_on (μ := MeasureTheory.volume) h.le (hd.continuous.abs.intervalIntegrable a b)
      (continuous_const.intervalIntegrable a b) (fun x hx => (cm hx).trans hh)
    simp at t
    exact (abs_pos.mpr hn).not_ge (l.trans t)
  have t := integral_lt_integral_of_continuousOn_of_le_of_exists_lt h
    hd.continuous.abs.continuousOn continuousOn_const m (by
      rcases hz with z|z
      · exact ⟨a,left_mem_Icc.mpr h.le,by simpa [z] using pos⟩
      · exact ⟨b,right_mem_Icc.mpr h.le,by simpa [z] using pos⟩)
  rw [integral_const, smul_eq_mul] at t
  refine (l.trans_lt t).trans_le (mul_le_mul_of_nonneg_left ?_ (sub_nonneg.mpr h.le))
  have aux (x y : ℝ) (ax : a ≤ x) (xy : x ≤ y) (yb : y ≤ b) :
      |deriv u y - deriv u x| ≤ ∫ z in a..b, |deriv (deriv u) z| := by
    rw [← integral_deriv_eq_sub (fun z _ => hd.differentiable one_ne_zero z)
      (hc.intervalIntegrable x y)]
    exact (abs_integral_le_integral_abs xy).trans (integral_mono_interval ax xy yb
      (Filter.Eventually.of_forall fun _ => abs_nonneg _) (hc.abs.intervalIntegrable a b))
  rcases hz with z|z
  · simpa [z] using aux a c le_rfl cc.1 cc.2
  · simpa [z] using aux c b cc.1 cc.2 le_rfl

theorem problem1 (q u : ℝ → ℝ) (a b : ℝ) (hab : a < b)
    (hq : ContinuousOn q (Set.Icc a b)) (hu : ContDiff ℝ 2 u)
    (hode : ∀ x ∈ Set.Ioo a b, deriv (deriv u) x + q x * u x = 0)
    (ha : u a = 0) (hb : u b = 0) (hne : ∃ x ∈ Set.Ioo a b, u x ≠ 0) :
    4 < (b - a) * ∫ x in a..b, |q x| := by
  obtain ⟨x,hx,hne⟩ := hne
  obtain ⟨c,hc,hm⟩ := isCompact_Icc.exists_isMaxOn (nonempty_Icc.mpr hab.le)
    hu.continuous.abs.continuousOn
  have pos : 0 < |u c| := (abs_pos.mpr hne).trans_le (hm (Ioo_subset_Icc_self hx))
  have ac : a < c := hc.1.lt_of_ne (by rintro rfl; simp [ha] at pos)
  have cb : c < b := hc.2.lt_of_ne (by rintro rfl; simp [hb] at pos)
  have z : deriv u c = 0 := by
    have nh := Icc_mem_nhds ac cb
    rcases le_total 0 (u c) with h|h
    · apply IsLocalMax.deriv_eq_zero
      exact Filter.eventually_of_mem nh fun y hy =>
        (le_abs_self (u y)).trans ((hm hy).trans (abs_of_nonneg h).le)
    · apply IsLocalMin.deriv_eq_zero
      exact Filter.eventually_of_mem nh fun y hy => by
        have t : |u y| ≤ |u c| := hm hy
        rw [abs_of_nonpos h] at t
        linarith [neg_le_abs (u y)]
  have n := abs_pos.mp pos
  have l := bound u hu a c ac (by simpa [ha]) (.inr z)
  have r := bound u hu c b cb (by simpa [hb]) (.inl z)
  simp only [ha,hb,sub_zero,zero_sub,abs_neg] at l r
  have hd : ContDiff ℝ 1 (deriv u) := hu.deriv' (n := 1)
  have cont := (hd.continuous_deriv le_rfl).abs
  have t := integral_mono_on_of_le_Ioo (μ := MeasureTheory.volume) hab.le (cont.intervalIntegrable a b)
    (ContinuousOn.intervalIntegrable_of_Icc hab.le (continuousOn_const.mul hq.abs))
    (g := fun x => |u c| * |q x|) (by
      intro y hy
      rw [show deriv (deriv u) y = -(q y * u y) by linarith [hode y hy],
        abs_neg, abs_mul, mul_comm]
      exact mul_le_mul_of_nonneg_right (hm (Ioo_subset_Icc_self hy)) (abs_nonneg _))
  rw [integral_const_mul, ← integral_add_adjacent_intervals
    (cont.intervalIntegrable a c) (cont.intervalIntegrable c b)] at t
  have k := (add_lt_add (mul_lt_mul_of_pos_right l (sub_pos.mpr cb))
    (mul_lt_mul_of_pos_right r (sub_pos.mpr ac)))
  have j := mul_le_mul_of_nonneg_left t (mul_pos (sub_pos.mpr ac) (sub_pos.mpr cb)).le
  apply lt_of_mul_lt_mul_right _ (mul_pos (mul_pos (sub_pos.mpr ac) (sub_pos.mpr cb)) pos).le
  linarith only [mul_lt_mul_of_pos_right (k.trans_le ((le_of_eq (by ring)).trans j)) (sub_pos.mpr hab),
    mul_nonneg (sq_nonneg ((c-a)-(b-c))) pos.le]
#print axioms problem1

#print axioms problem1
#check @problem1
