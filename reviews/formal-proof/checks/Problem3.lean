import Mathlib.Analysis.Complex.Polynomial.Basic
import Mathlib.Tactic.Linarith
open Polynomial Finset

private lemma far (f : ℤ[X]) (fnz : f ≠ 0)
    (hd : ∀ n, 0 ≤ f.coeff n ∧ f.coeff n ≤ 9) (z : ℂ)
    (hz : eval z (f.map (Int.castRingHom ℂ)) = 0) : 1 < ‖10-z‖ := by
  by_contra! h
  have re : 9 ≤ z.re := by
    have t := (Complex.re_le_norm _).trans h
    norm_num at t
    linarith
  have zn := re.trans (Complex.re_le_norm z)
  have bd (n : ℕ) :
      ‖∑ i ∈ range n, (f.coeff i : ℂ)*z^i‖ ≤ 2*‖z‖^n := by
    induction n with
    | zero => simp
    | succ n ih =>
      rw [sum_range_succ,pow_succ]
      apply (norm_add_le ..).trans
      rw [norm_mul,Complex.norm_intCast,norm_pow,abs_of_nonneg (by exact_mod_cast (hd n).1)]
      have up : (f.coeff n : ℝ) ≤ 9 := by exact_mod_cast (hd n).2
      nlinarith only [ih,mul_le_mul_of_nonneg_right up (pow_nonneg (norm_nonneg z) n),
        mul_le_mul_of_nonneg_left zn (pow_nonneg (norm_nonneg z) n),pow_nonneg (norm_nonneg z) n]
  have lc : 1 ≤ (f.coeff f.natDegree : ℝ) := by
    have ne : f.coeff f.natDegree ≠ 0 := leadingCoeff_ne_zero.mpr fnz
    have := (hd f.natDegree).1
    exact_mod_cast (show 1 ≤ f.coeff f.natDegree by omega)
  rw [eval_eq_sum_range,natDegree_map_eq_of_injective (show Function.Injective
    (Int.castRingHom ℂ) from Int.cast_injective)] at hz
  simp only [coeff_map,Int.coe_castRingHom] at hz
  cases e : f.natDegree with
  | zero =>
    rw [e] at hz lc
    simp at hz
    norm_num [hz] at lc
  | succ n =>
    rw [e] at hz lc
    rw [sum_range_succ,sum_range_succ,pow_succ,add_assoc,
      show (f.coeff n : ℂ)*z^n + (f.coeff (n+1) : ℂ)*(z^n*z) =
        ((f.coeff n : ℂ) + (f.coeff (n+1) : ℂ)*z)*z^n by ring] at hz
    have t := bd n
    rw [eq_neg_of_add_eq_zero_left hz,norm_neg,norm_mul,norm_pow] at t
    have w := le_of_mul_le_mul_right t (pow_pos (by linarith : 0 < ‖z‖) n)
    have u := (Complex.re_le_norm _).trans w
    simp at u
    have nn : (0 : ℝ) ≤ f.coeff n := by exact_mod_cast (hd n).1
    nlinarith

private lemma bigProd (s : Multiset ℂ) (h : ∀ z ∈ s, 1 < ‖10-z‖) (ne : s ≠ 0) :
    1 < ‖(s.map (10-·)).prod‖ := by
  induction s using Multiset.induction_on with
  | empty => contradiction
  | cons z s ih =>
    rw [Multiset.map_cons,Multiset.prod_cons,norm_mul]
    have a := h z (by simp)
    by_cases e : s = 0
    · simpa [e] using a
    exact one_lt_mul_of_lt_of_le a (ih (fun y hy => h y (by simp [hy])) e).le

open Polynomial in
theorem problem3 (f : ℤ[X]) (hdigit : ∀ n, 0 ≤ f.coeff n ∧ f.coeff n ≤ 9)
    (hp : Prime (f.eval 10)) : Irreducible f := by
  have fnz : f ≠ 0 := fun e => hp.ne_zero (by simp [e])
  have aux (g : ℤ[X]) (dv : g ∣ f) (un : IsUnit (g.eval 10)) : IsUnit g := by
    by_cases d : g.natDegree = 0
    · rw [eq_C_of_natDegree_eq_zero d] at un ⊢
      rw [eval_C] at un
      exact un.map C
    let i := Int.castRingHom ℂ
    have inj : Function.Injective i := Int.cast_injective
    have gn : g ≠ 0 := by intro e; simp [e] at d
    have lc : 1 ≤ ‖(g.map i).leadingCoeff‖ := by
      rw [leadingCoeff_map_of_injective inj]
      change 1 ≤ ‖(g.leadingCoeff : ℂ)‖
      rw [Complex.norm_intCast]
      have := leadingCoeff_ne_zero.mpr gn
      exact_mod_cast (show (1 : ℤ) ≤ |g.leadingCoeff| by have := abs_pos.mpr this; omega)
    have sp := IsAlgClosed.splits (g.map i)
    have ne : (g.map i).roots ≠ 0 := by
      intro e
      have t := sp.natDegree_eq_card_roots
      rw [natDegree_map_eq_of_injective inj,e,Multiset.card_zero] at t
      contradiction
    have h := bigProd (g.map i).roots (by
      intro z hz
      apply far f fnz hdigit
      obtain ⟨b,eb⟩ := dv
      have root : eval z (g.map i) = 0 := (mem_roots (by
        intro e; simp [e] at ne)).mp hz
      change eval z (f.map i) = 0
      rw [eb,Polynomial.map_mul,eval_mul,root,zero_mul]) ne
    have t : 1 < ‖eval (i 10) (g.map i)‖ := by
      rw [sp.eval_eq_prod_roots,norm_mul, map_ofNat]
      exact lt_of_lt_of_le h (le_mul_of_one_le_left (norm_nonneg _) lc)
    rw [eval_map_apply] at t
    rcases Int.isUnit_iff.mp un with e|e <;> simp [e] at t
  refine ⟨fun h => hp.not_isUnit (h.map (evalRingHom 10)), ?_⟩
  intro a b e
  have t := hp.irreducible.isUnit_or_isUnit (show f.eval 10 = a.eval 10 * b.eval 10 by rw [e,eval_mul])
  exact t.imp (aux a (by rw [e]; exact dvd_mul_right ..)) (aux b (by rw [e]; exact dvd_mul_left ..))

#print axioms problem3

#print axioms problem3
#check @problem3
