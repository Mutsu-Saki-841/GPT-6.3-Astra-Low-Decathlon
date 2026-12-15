import Mathlib.LinearAlgebra.Lagrange
import Mathlib.FieldTheory.Finite.Basic
import Mathlib.Data.Set.Card
import Mathlib.Tactic.Linarith
import Mathlib.Data.Nat.Choose.Dvd
import Mathlib.Tactic.LinearCombination
open Polynomial Finset

set_option maxHeartbeats 800000
variable {p : ℕ} [Fact p.Prime]

private lemma topSum (hp : 2 < p) (P : (ZMod p)[X]) (h : P.natDegree = p-1) :
    (∑ x : ZMod p, P.eval x) ≠ 0 := by
  have hs : ∑ x : ZMod p, x^(p-1) = -1 := by
    calc
      _ = ∑ x : ZMod p, ((1 : ZMod p) - if x = 0 then 1 else 0) := by
        apply sum_congr rfl
        intro x _
        by_cases e : x = 0
        · simp [e, zero_pow (show p-1 ≠ 0 by omega)]
        · simpa [e, ZMod.card] using FiniteField.pow_card_sub_one_eq_one x e
      _ = _ := by simp [sum_sub_distrib, ZMod.card]
  simp_rw [eval_eq_sum_range]
  rw [sum_comm, sum_range_succ]
  have z : (∑ i ∈ range P.natDegree, ∑ x : ZMod p, P.coeff i * x^i) = 0 := by
    apply sum_eq_zero
    intro i hi
    rw [← mul_sum, FiniteField.sum_pow_lt_card_sub_one _ _ (by simpa [ZMod.card, ← h] using mem_range.mp hi), mul_zero]
  rw [z, zero_add, ← mul_sum, coeff_natDegree, h, hs]
  exact mul_ne_zero (leadingCoeff_ne_zero.mpr (by intro e; simp [e] at h; omega)) (by simp)

theorem problem2 (p : ℕ) [Fact p.Prime] (hp : 2 < p)
    (f : ZMod p → ZMod p)
    (hf : ¬ ∃ a b : ZMod p, ∀ x, f x = a * x + b) :
    p + 3 ≤ 2 * Set.ncard {m : ZMod p |
      ∃ x y : ZMod p, x ≠ y ∧ f x - f y = m * (x - y)} := by
  classical
  let P := Lagrange.interpolate univ id f
  have ev : ∀ x, eval x P = f x := fun x =>
    Lagrange.eval_interpolate_at_node f (s := univ) (Set.injOn_id _) (mem_univ x)
  let d := P.natDegree
  have dl : 2 ≤ d := by
    by_contra! h
    apply hf
    refine ⟨P.coeff 1,P.coeff 0,fun x => ?_⟩
    rw [← ev, congrArg (eval x) (eq_X_add_C_of_natDegree_le_one (p := P) (by omega))]
    simp
  have du : d < p := by
    have t : P.degree < (p : WithBot ℕ) := by
      simpa [P,ZMod.card] using Lagrange.degree_interpolate_lt f
        (s := univ) (v := id) (Set.injOn_id _)
    rw [degree_eq_natDegree (by intro e; unfold d at dl; simp [e] at dl)] at t
    exact_mod_cast t
  let q := (p-1) / d
  let r := (p-1) % d
  have rm : r < d := Nat.mod_lt _ (by omega)
  have eq : r + d*q = p-1 := Nat.mod_add_div _ _
  have qp : 0 < q := Nat.div_pos (by omega) (by omega)
  let k := r+q
  have kk : 2*k ≤ p-1 := by
    unfold k
    by_cases h : q = 1
    · rw [h,mul_one] at eq
      obtain ⟨j,hj⟩ := (Fact.out : p.Prime).odd_of_ne_two (by omega)
      omega
    · by_cases dd : d = 2
      · rw [dd] at eq
        obtain ⟨j,hj⟩ := (Fact.out : p.Prime).odd_of_ne_two (by omega)
        omega
      have mulb := Nat.mul_le_mul_left (d-2) (show 2 ≤ q by omega)
      rw [Nat.sub_mul, Nat.sub_mul] at mulb
      have le := Nat.mul_le_mul_right q dl
      have rr : r ≤ d*q - 2*q := by omega
      have t : r + 2*q ≤ d*q := Nat.add_le_of_le_sub le rr
      calc
        _ ≤ r + d*q := by linarith only [t]
        _ = _ := eq
  let D := {m : ZMod p | ∃ x y : ZMod p, x ≠ y ∧ f x - f y = m * (x - y)}
  change p+3 ≤ 2*D.ncard
  by_contra! bad
  have card := Set.ncard_add_ncard_compl D
  rw [Nat.card_eq_fintype_card, ZMod.card] at card
  let a := fun i : ℕ => ∑ x : ZMod p, x^i * f x^(k-i) * (k.choose i : ZMod p)
  let T : (ZMod p)[X] := ∑ i ∈ range k, C (a i) * X^i
  have sk := FiniteField.sum_pow_lt_card_sub_one (ZMod p) k (by rw [ZMod.card]; omega)
  have tz : T = 0 := by
    apply eq_zero_of_natDegree_lt_card_of_eval_eq_zero T
      (f := fun m : ↥(Dᶜ) => -m.val) (fun _ _ h => Subtype.ext (neg_injective h))
    · intro m
      have inj : Function.Injective (fun x => -m.val * x + f x) := by
        intro x y e
        by_contra ne
        apply m.property
        exact ⟨x,y,ne,by linear_combination e⟩
      let E := Equiv.ofBijective _ (Finite.injective_iff_bijective.mp inj)
      have ez := (Equiv.sum_comp E (fun x => x^k)).trans sk
      change (∑ x, (-m.val*x + f x)^k) = 0 at ez
      simp_rw [add_pow, mul_pow] at ez
      rw [sum_comm,sum_range_succ] at ez
      have last : (∑ x, (-m.val)^k * x^k * f x^(k-k) * (k.choose k : ZMod p)) = 0 := by
        simp [← mul_sum,sk]
      rw [last,add_zero] at ez
      rw [← ez]
      unfold T
      rw [eval_finsetSum]
      apply sum_congr rfl
      intro i _
      simp only [eval_mul, eval_C, eval_pow, eval_X,a,sum_mul]
      exact sum_congr rfl fun x _ => by ring
    · have b : T.natDegree ≤ k-1 := by
        apply natDegree_sum_le_of_forall_le
        intro i hi
        exact (natDegree_C_mul_le _ _).trans (by rw [natDegree_X_pow]; have := mem_range.mp hi; omega)
      change T.natDegree < Fintype.card ↥(Dᶜ)
      rw [← Nat.card_eq_fintype_card]
      change T.natDegree < Dᶜ.ncard
      unfold k at b kk
      omega
  have ar : a r = 0 := by
    have t := congrArg (fun R : (ZMod p)[X] => R.coeff r) tz
    simpa [T,finsetSum_coeff,coeff_C_mul_X_pow,show r < k by unfold k; omega] using t
  have ch : (k.choose r : ZMod p) ≠ 0 := by
    rw [Ne, ZMod.natCast_eq_zero_iff]
    intro h
    have t := (Fact.out : p.Prime).dvd_factorial.mp (h.trans
      (show k.choose r ∣ k.factorial by
        rw [← Nat.choose_mul_factorial_mul_factorial (show r ≤ k by unfold k; omega)]
        exact dvd_mul_of_dvd_left (dvd_mul_right _ _) _))
    omega
  unfold a at ar
  rw [← sum_mul] at ar
  apply topSum hp (X^r * P^q)
  · rw [natDegree_mul (by simp) (pow_ne_zero _ (by intro e; unfold d at dl; simp [e] at dl)),
      natDegree_X_pow,natDegree_pow,mul_comm q]
    exact eq
  · simpa [ev,k] using (mul_eq_zero.mp ar).resolve_right ch

#print axioms problem2

#print axioms problem2
#check @problem2
