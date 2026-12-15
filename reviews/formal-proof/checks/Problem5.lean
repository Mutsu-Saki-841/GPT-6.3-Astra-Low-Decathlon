import Mathlib.Data.Nat.Squarefree
import Mathlib.FieldTheory.Finite.Basic
import Mathlib.Tactic.LinearCombination
open Finset

set_option maxHeartbeats 1000000

private lemma splitSum {n : ℕ} (hs : Squarefree n) {R : Type} [CommRing R] (F : ℕ → R) :
    ∑ d ∈ n.divisors, F d = ∑ s ∈ n.primeFactors.powerset, F (∏ i ∈ s, i) := by
  have e (s : Finset ℕ) (h : s ∈ n.primeFactors.powerset) :
      (∏ i ∈ s, i).primeFactors = s :=
    Nat.primeFactors_prod fun i hi => (Nat.mem_primeFactors.mp (mem_powerset.mp h hi)).1
  symm
  apply sum_bij (fun s _ => ∏ i ∈ s, i)
  · intro s h
    refine Nat.mem_divisors.mpr ⟨?_,hs.ne_zero⟩
    exact (prod_dvd_prod_of_subset _ _ _ (mem_powerset.mp h)).trans
      (Nat.prod_primeFactors_of_squarefree hs).dvd
  · intro s h t k eq
    exact (e s h).symm.trans ((congrArg Nat.primeFactors eq).trans (e t k))
  · intro d hd
    have dv := (Nat.mem_divisors.mp hd).1
    exact ⟨d.primeFactors,mem_powerset.mpr (Nat.primeFactors_mono dv hs.ne_zero),
      Nat.prod_primeFactors_of_squarefree (hs.squarefree_of_dvd dv)⟩
  · intros; rfl

theorem problem5 (n p r m : ℕ) (hn : 0 < n) (hs : Squarefree n)
    (hr : r.Prime) (hf : r = 2 ^ (2 ^ m) + 1)
    (hp : p.Prime) (hpn : p ∣ n) (hpr : Nat.ModEq r p 1)
    (ha : ∀ x : ℤ, (n : ℤ) ∣ (∑ d ∈ n.divisors, x ^ d) - (n.divisors.card : ℤ) * x) :
    ∀ d ∈ n.divisors, Nat.ModEq r d 1 := by
  letI : Fact p.Prime := ⟨hp⟩
  letI : Fact r.Prime := ⟨hr⟩
  have rd := (Nat.modEq_iff_dvd' hp.one_lt.le).mp hpr.symm
  have rp : 2 < p := by have := Nat.le_of_dvd (by have := hp.one_lt; omega) rd; have := hr.two_le; omega
  have rr : 2 < r := by
    have : 2 ≤ 2^(2^m) := Nat.le_self_pow (by positivity) 2
    omega
  haveI : NeZero (p-1) := ⟨by omega⟩
  let ρ := ZMod.castHom rd (ZMod r)
  let K : ZMod p := n.divisors.card
  have hcast (x : ZMod p) : ∑ d ∈ n.divisors, x^d = K*x := by
    obtain ⟨y,hy⟩ := ha x.val
    have t := congrArg (Int.castRingHom (ZMod p)) hy
    have z : (n : ZMod p) = 0 := (ZMod.natCast_eq_zero_iff ..).mpr hpn
    simp [z] at t
    exact sub_eq_zero.mp t
  have fourier (F : ZMod r → ZMod p) :
      ∑ d ∈ n.divisors, F d = K * F 1 := by
    let G := fun (j : ZMod (p-1)) (d : ℕ) =>
      ∑ x : (ZMod p)ˣ, (x : ZMod p)^j.val * (x : ZMod p)^d
    have inv (d : ℕ) : (∑ j, F (-ρ j) * G j d) = -F d := by
      have form (j : ZMod (p-1)) : G j d = if j = -(d : ZMod (p-1)) then -1 else 0 := by
        unfold G
        simp_rw [← pow_add]
        rw [FiniteField.sum_pow_units,ZMod.card]
        simp only [← ZMod.natCast_eq_zero_iff,
          Nat.cast_add,ZMod.natCast_zmod_val,← eq_neg_iff_add_eq_zero]
      simp [form]
    have e (j : ZMod (p-1)) : ∑ d ∈ n.divisors, G j d = K * G j 1 := by
      unfold G
      rw [sum_comm,mul_sum]
      apply sum_congr rfl
      intro x _
      rw [← mul_sum,hcast,pow_one]
      ring
    have t := congrArg (fun g : ZMod (p-1) → ZMod p => ∑ j, F (-ρ j) * g j) (funext e)
    change (∑ j, F (-ρ j) * ∑ d ∈ n.divisors, G j d) = ∑ j, F (-ρ j) * (K * G j 1) at t
    simp_rw [mul_sum, mul_left_comm (F _) K] at t
    rw [sum_comm,← mul_sum, inv] at t
    simpa [inv] using t
  have kn : K ≠ 0 := by
    have t := splitSum hs (fun _ => (1 : ZMod p))
    have two : (2 : ZMod p) ≠ 0 := by
      exact_mod_cast (show ((2 : ℕ) : ZMod p) ≠ 0 from
        fun e => (Nat.le_of_dvd (by decide) ((ZMod.natCast_eq_zero_iff ..).mp e)).not_gt rp)
    simp [card_powerset] at t
    unfold K
    rw [t]
    exact pow_ne_zero _ two
  have test (F : ZMod r → ZMod p) (one : F 1 = 1)
      (mul : ∀ s ⊆ n.primeFactors, F (∏ i ∈ s, (i : ZMod r)) = ∏ i ∈ s, F i) :
      (∏ i ∈ n.primeFactors, (1 + F i)) = K := by
    rw [prod_one_add,← mul_one K,← one,← fourier,splitSum hs]
    apply sum_congr rfl
    intro s h
    rw [Nat.cast_prod,mul s (mem_powerset.mp h)]
  have nz : ∀ i ∈ n.primeFactors, (i : ZMod r) ≠ 0 := by
    intro i hi e
    have ir : i = r := (Nat.prime_dvd_prime_iff_eq hr (Nat.mem_primeFactors.mp hi).1).mp
      ((ZMod.natCast_eq_zero_iff ..).mp e) |>.symm
    let F : ZMod r → ZMod p := fun x => if x = 0 then 0 else 1
    have t := test F (by simp [F]) (by
      intro s _
      by_cases h : ∃ i ∈ s, (i : ZMod r) = 0
      · obtain ⟨j,hj,z⟩ := h
        rw [prod_eq_zero hj z, prod_eq_zero hj (show F j = 0 by simp [F,z])]
        simp [F]
      · push Not at h
        rw [prod_eq_one (f := fun j : ℕ => F j) (fun j hj => by simp [F,h j hj])]
        simp [F,prod_ne_zero_iff.mpr h])
    have u := test (fun _ => 1) rfl (by simp)
    rw [← mul_prod_erase _ _ hi] at t u
    have a : (∏ j ∈ n.primeFactors.erase i, (1 + F j)) =
        ∏ _j ∈ n.primeFactors.erase i, (1 + (1 : ZMod p)) := by
      apply prod_congr rfl
      intro j hj
      obtain ⟨ne,mem⟩ := mem_erase.mp hj
      have z : (j : ZMod r) ≠ 0 := fun eq => ne (((Nat.prime_dvd_prime_iff_eq hr
        (Nat.mem_primeFactors.mp mem).1).mp ((ZMod.natCast_eq_zero_iff ..).mp eq)).symm.trans ir.symm)
      simp [F,z]
    rw [a,show F i = 0 by simp [F,e],add_zero,one_mul] at t
    rw [t,add_mul,one_mul,add_eq_right] at u
    exact kn u
  have descend (k : ℕ) (H : ∀ i ∈ n.primeFactors, (i : ZMod r)^(2^k) = 1) :
      ∀ i ∈ n.primeFactors, (i : ZMod r) = 1 := by
    induction k with
    | zero => simpa using H
    | succ k ih =>
      apply ih
      let a := 2^k
      let F : ZMod r → ZMod p := fun x => if x^a = 1 then 1 else -1
      have signs (i : ℕ) (hi : i ∈ n.primeFactors) :
          (i : ZMod r)^a = 1 ∨ (i : ZMod r)^a = -1 := by
        apply sq_eq_one_iff.mp
        rw [← pow_mul]
        simpa [a,pow_succ] using H i hi
      have neg : (-1 : ZMod r) ≠ 1 := by
        intro h
        have z : ((2 : ℕ) : ZMod r) = 0 := by push_cast; linear_combination -h
        exact (Nat.le_of_dvd (by decide) ((ZMod.natCast_eq_zero_iff ..).mp z)).not_gt rr
      have t := test F (by simp [F]) (by
        intro s sub
        have aux : ((∏ i ∈ s, (i : ZMod r))^a = 1 ∧ (∏ i ∈ s, F i) = 1) ∨
            ((∏ i ∈ s, (i : ZMod r))^a = -1 ∧ (∏ i ∈ s, F i) = -1) := by
          induction s using Finset.induction_on with
          | empty => simp
          | @insert i s hi ih =>
            rw [prod_insert hi,prod_insert hi,mul_pow]
            rcases signs i (sub (mem_insert_self ..)) with h|h <;>
              rcases ih (Subset.trans (subset_insert ..) sub) with ⟨x,y⟩|⟨x,y⟩ <;>
              rw [x,y] <;> simp [F,h,neg]
        rcases aux with ⟨x,y⟩|⟨x,y⟩ <;> rw [y] <;> simp [F,x,neg])
      intro i hi
      by_contra e
      apply kn
      rw [← t]
      exact prod_eq_zero hi (by simp [F,show (i : ZMod r)^a ≠ 1 from e])
  have all := descend (2^m) (by
    intro i hi
    simpa [ZMod.card,show r-1 = 2^(2^m) by omega] using
      FiniteField.pow_card_sub_one_eq_one (i : ZMod r) (nz i hi))
  intro d hd
  have dv := (Nat.mem_divisors.mp hd).1
  apply (ZMod.natCast_eq_natCast_iff ..).mp
  rw [← Nat.prod_primeFactors_of_squarefree (hs.squarefree_of_dvd dv), Nat.cast_prod,Nat.cast_one]
  exact prod_eq_one fun i hi => all i (Nat.primeFactors_mono dv hn.ne' hi)

#print axioms problem5

#print axioms problem5
#check @problem5
