import Mathlib.Combinatorics.Additive.ErdosGinzburgZiv
import Mathlib.Data.Nat.Choose.Lucas
import Mathlib.Algebra.BigOperators.Group.Finset.Powerset
import Mathlib.Tactic.LinearCombination
open Finset
set_option maxHeartbeats 1200000
set_option maxRecDepth 4000
variable {p : ℕ} [Fact p.Prime] {ι : Type} [DecidableEq ι]
private abbrev G (p : ℕ) := ZMod p × ZMod p × ZMod p
private abbrev Fn (p : ℕ) := ℕ → G p → ZMod p
private def sh (f : Fn p) (b : ℕ) (v : G p) : Fn p := fun n x => f (b+n) (v+x)
private def Deg : ℕ → Fn p → Prop
  | 0, f => ∀ b ≤ 1, ∀ v, sh f b v = f
  | d+1, f => ∀ b ≤ 1, ∀ v, Deg d (sh f b v - f)

private lemma dc (c : ZMod p) (d : ℕ) : Deg d (fun _ _ => c) := by
  induction d generalizing c with
  | zero => rw [Deg]; intros; rfl
  | succ d ih =>
    rw [Deg]; intro b hb v
    exact ih (c-c)

private lemma ds {d : ℕ} {f g : Fn p} (hf : Deg d f) (hg : Deg d g) : Deg d (f-g) := by
  induction d generalizing f g with
  | zero =>
    rw [Deg] at *
    intro b hb v
    change sh f b v - sh g b v = _
    rw [hf b hb,hg b hb]
  | succ d ih =>
    rw [Deg] at *
    intro b hb v
    change Deg d (sh f b v - sh g b v - (f-g))
    rw [sub_sub_sub_comm]
    exact ih (hf b hb v) (hg b hb v)

private lemma tr {d : ℕ} {f : Fn p} (hf : Deg d f) (b : ℕ) (v : G p) :
    Deg d (sh f b v) := by
  induction d generalizing f with
  | zero =>
    rw [Deg] at *
    intro a ha u
    rw [show sh (sh f b v) a u = sh (sh f a u) b v by
      funext n x; simp [sh,add_left_comm], hf a ha]
  | succ d ih =>
    rw [Deg] at *
    intro a ha u
    rw [show sh (sh f b v) a u = sh (sh f a u) b v by
      funext n x; simp [sh,add_left_comm]]
    exact ih (hf a ha u)

private lemma dm {d e : ℕ} {f g : Fn p} (hf : Deg d f) (hg : Deg e g) :
    Deg (d+e) (f*g) := by
  induction d generalizing e f g with
  | zero =>
    rw [Nat.zero_add]
    induction e generalizing g with
    | zero =>
      rw [Deg] at *
      intro a ha u
      change sh f a u * sh g a u = _
      rw [hf a ha,hg a ha]
    | succ e ih =>
      rw [Deg] at hf
      rw [Deg] at hg ⊢
      intro a ha u
      change Deg e (sh f a u * sh g a u - f*g)
      rw [hf a ha,← mul_sub]
      exact ih (hg a ha u)
  | succ d ih =>
    induction e generalizing g with
    | zero =>
      rw [Nat.add_zero,Deg]
      rw [Deg] at hf
      rw [Deg] at hg
      intro a ha u
      change Deg d (sh f a u * sh g a u - f*g)
      rw [hg a ha,← sub_mul]
      rw [← Deg] at hg
      exact ih (hf a ha u) hg
    | succ e je =>
      rw [Nat.add_succ,Deg]
      intro a ha u
      have h := tr hg a u
      rw [Deg] at hf
      rw [Deg] at hg
      have l := ih (hf a ha u) h
      rw [show d+(e+1) = d+1+e by omega] at l
      have r := je (hg a ha u)
      have t := ds l (ds (dc 0 _) r)
      change Deg _ (sh f a u * sh g a u - f*g)
      convert t using 1
      change _ = _ - ((0 : Fn p) - _)
      ring

private lemma dp {f : Fn p} (hf : Deg 1 f) (k : ℕ) : Deg k (f^k) := by
  induction k with
  | zero => rw [pow_zero]; exact dc 1 _
  | succ k ih => rw [pow_succ]; exact dm ih hf

private lemma chooseDeg (k : ℕ) : Deg (p := p) k (fun n _ => n.choose k) := by
  induction k with
  | zero => simp only [Nat.choose_zero_right,Nat.cast_one]; exact dc 1 _
  | succ k ih =>
    rw [Deg]
    intro b hb v
    interval_cases b
    · convert dc (0 : ZMod p) k using 1
      funext n x; simp [sh]
    · convert ih using 1
      funext n x; simp [sh,add_comm 1 n,Nat.choose_succ_succ]

private lemma alt (s : Finset ι) (w : ι → G p) (d : ℕ) (f : Fn p) (hf : Deg d f)
    (lt : d < s.card) : ∑ t ∈ s.powerset, (-1 : ZMod p)^t.card * f t.card (∑ i ∈ t, w i) = 0 := by
  induction s using Finset.induction_on generalizing d f with
  | empty => simp at lt
  | @insert a s ha ih =>
    rw [card_insert_of_notMem ha] at lt
    rw [sum_powerset_insert ha, ← sum_add_distrib]
    have eq : ∀ t ∈ s.powerset, (-1 : ZMod p)^t.card*f t.card (∑ i ∈ t,w i) +
        (-1 : ZMod p)^(insert a t).card*f (insert a t).card (∑ i ∈ insert a t,w i) =
        -((-1 : ZMod p)^t.card*(sh f 1 (w a)-f) t.card (∑ i ∈ t,w i)) := by
      intro t ht
      have m : a ∉ t := fun h => ha (mem_powerset.mp ht h)
      rw [card_insert_of_notMem m,sum_insert m,pow_succ]
      simp only [Pi.sub_apply,sh,add_comm 1 t.card]
      ring
    rw [sum_congr rfl eq,sum_neg_distrib]
    cases d with
    | zero => rw [Deg] at hf; simp [hf 1 le_rfl]
    | succ d => rw [Deg] at hf; rw [ih d _ (hf 1 le_rfl _) (by omega),neg_zero]

private def indic (p : ℕ) [Fact p.Prime] : Fn p := fun _ x => if x = 0 then 1 else 0
private lemma idg : Deg (3*(p-1)) (indic p) := by
  let X : Fn p := fun _ x => x.1
  let Y : Fn p := fun _ x => x.2.1
  let Z : Fn p := fun _ x => x.2.2
  have dx : Deg 1 X := by
    rw [Deg]; intro b hb v
    convert dc v.1 0 using 1
    funext n x; simp [X,sh]
  have dy : Deg 1 Y := by
    rw [Deg]; intro b hb v
    convert dc v.2.1 0 using 1
    funext n x; simp [Y,sh]
  have dz : Deg 1 Z := by
    rw [Deg]; intro b hb v
    convert dc v.2.2 0 using 1
    funext n x; simp [Z,sh]
  rw [show 3*(p-1) = (p-1)+(p-1)+(p-1) by omega]
  convert dm (dm (ds (dc 1 _) (dp dx (p-1))) (ds (dc 1 _) (dp dy (p-1))))
    (ds (dc 1 _) (dp dz (p-1))) using 1
  funext n x
  simp [indic,X,Y,Z,ZMod.pow_card_sub_one,Prod.ext_iff]
  split_ifs <;> simp_all

private abbrev Pt (p : ℕ) := ZMod p × ZMod p
private def hits (f : ι → Pt p) (s : Finset ι) (k : ℕ) :=
  s.powerset.filter fun t => t.card = k ∧ ∑ i ∈ t, f i = 0
private lemma mh {f : ι → Pt p} {s t : Finset ι} {k : ℕ} :
    t ∈ hits f s k ↔ t ⊆ s ∧ t.card = k ∧ ∑ i ∈ t, f i = 0 := by
  simp [hits]
private def weight (f : ι → Pt p) (b : ZMod p) (t : Finset ι) :=
  (-1:ZMod p)^t.card * (if b + t.card = 0 ∧ ∑ i ∈ t, f i = 0 then 1 else 0)

private lemma zeroSum (f : ι → Pt p) (s : Finset ι) (h : 3*p-2 ≤ s.card) :
    ∑ t ∈ s.powerset, weight f 0 t = 0 := by
  have eq (t : Finset ι) : (∑ i ∈ t, ((1:ZMod p),f i)) = ((t.card:ZMod p),∑ i ∈ t,f i) := by
    induction t using Finset.induction_on with
    | empty => simp; rfl
    | @insert i t hi ih => simp [hi,ih,add_comm]
  simpa [weight,eq,indic,Prod.ext_iff] using alt s (fun i => ((1:ZMod p),f i)) _ _ idg (by
    have := (Fact.out : p.Prime).two_le; omega)

private lemma weighted (f : ι → Pt p) (s : Finset ι) (h : 4*p-3 ≤ s.card) :
    ∑ t ∈ s.powerset, ((t.card.choose p:ZMod p)-1)*(weight f 1 t - weight f 0 t) = 0 := by
  have eq (t : Finset ι) : (∑ i ∈ t, ((1:ZMod p),f i)) = ((t.card:ZMod p),∑ i ∈ t,f i) := by
    induction t using Finset.induction_on with
    | empty => simp; rfl
    | @insert i t hi ih => simp [hi,ih,add_comm]
  have hp := (Fact.out : p.Prime).two_le
  have hd := idg (p := p)
  rw [show 3*(p-1) = (3*p-4)+1 by omega,Deg] at hd
  have t := alt s (fun i => ((1:ZMod p),f i)) _
    _ (dm (ds (chooseDeg p) (dc 1 p)) (hd 0 (by decide) (1,0))) (by omega)
  refine Eq.trans ?_ t
  apply sum_congr rfl
  intro u _
  rw [eq]
  simp only [weight,Pi.mul_apply,Pi.sub_apply,sh,indic,Prod.mk_add_mk,zero_add,
    Prod.mk_eq_zero]
  ring

private lemma luc (n : ℕ) : (n.choose p : ZMod p) = ↑(n / p) := by
  have t := (ZMod.natCast_eq_natCast_iff _ _ p).mpr
    (Choose.choose_modEq_choose_mod_mul_choose_div_nat (n := n) (k := p))
  simpa [Nat.div_self (Fact.out : p.Prime).pos] using t

private lemma cases4 {n : ℕ} (h : n < 4*p) (z : (n : ZMod p) = 0) :
    n = 0 ∨ n = p ∨ n = 2*p ∨ n = 3*p := by
  obtain ⟨k,rfl⟩ := (ZMod.natCast_eq_zero_iff ..).mp z
  rw [mul_comm p k] at h ⊢
  have := Nat.lt_of_mul_lt_mul_right h
  interval_cases k <;> simp

private lemma count2 (f : ι → Pt p) (s : Finset ι) (hs : 3*p-2 ≤ s.card)
    (small : s.card < 3*p)
    (no : ∀ t ⊆ s, t.card = p → ∑ i ∈ t, f i ≠ 0) :
    ((hits f s (2*p)).card : ZMod p) = -1 := by
  have hp := (Fact.out : p.Prime).two_le
  have eq : ∑ t ∈ s.powerset, weight f 0 t =
      ∑ t ∈ s.powerset, ((if t = ∅ then (1:ZMod p) else 0) +
        if t.card = 2*p ∧ ∑ i ∈ t, f i = 0 then 1 else 0) := by
    apply sum_congr rfl
    intro t ht
    have sub := mem_powerset.mp ht
    have le := card_le_card sub
    by_cases e : t = ∅
    · simp [e,weight,show p ≠ 0 by omega]
    have ne := card_ne_zero.mpr (nonempty_iff_ne_empty.mpr e)
    by_cases b : t.card = 2*p
    · simp [weight,e,b,pow_mul]
    have bad : ¬ ((t.card : ZMod p) = 0 ∧ ∑ i ∈ t, f i = 0) := by
      rintro ⟨h,z⟩
      exact no t sub (by have := cases4 (by omega : t.card < 4*p) h; omega) z
    simp [weight,bad,b,e]
  rw [zeroSum f s hs,sum_add_distrib,sum_ite_eq',if_pos (by simp),sum_boole] at eq
  unfold hits
  linear_combination -eq

private lemma no3 (f : ι → Pt p) (s : Finset ι)
    (no : ∀ t ⊆ s, t.card = p → ∑ i ∈ t, f i ≠ 0) :
    ∀ t ⊆ s, t.card = 3*p → ∑ i ∈ t, f i ≠ 0 := by
  intro t sub h z
  have hp := (Fact.out : p.Prime).two_le
  obtain ⟨u,ut,hu⟩ := exists_subset_card_eq (show 3*p-1 ≤ t.card by omega)
  have b := count2 f u (by omega) (by omega) (fun a ha => no a (ha.trans (ut.trans sub)))
  have ne : (hits f u (2*p)).Nonempty := by
    by_contra! e
    simp [e] at b
  obtain ⟨v,hv⟩ := ne
  obtain ⟨vu,cv,sv⟩ := mh.mp hv
  exact no (t \ v) (sdiff_subset.trans sub) (by rw [card_sdiff_of_subset (vu.trans ut)]; omega)
    (by rw [sum_sdiff_eq_sub (vu.trans ut),z,sv,sub_zero])

private lemma pairs (f : ι → Pt p) (s : Finset ι) (hs : s.card = 4*p-3)
    (no : ∀ t ⊆ s, t.card = p → ∑ i ∈ t, f i ≠ 0) :
    ((hits f s (p-1)).card : ZMod p) = (hits f s (3*p-1)).card := by
  have hp := (Fact.out : p.Prime).two_le
  let A := hits f s (p-1)
  let C := hits f s (3*p-1)
  have eq : (A.sigma (fun a => hits f (s \ a) (2*p))).card =
      (C.sigma (fun c => hits f c (2*p))).card := by
    refine card_bij' (fun x _ => ⟨x.1 ∪ x.2,x.2⟩) (fun x _ => ⟨x.1 \ x.2,x.2⟩) ?_ ?_ ?_ ?_
    · rintro ⟨a,b⟩ h
      rw [mem_sigma] at h
      obtain ⟨ha,hb⟩ := h
      obtain ⟨sa,ca,za⟩ := mh.mp ha
      obtain ⟨sb,cb,zb⟩ := mh.mp hb
      have dj := disjoint_sdiff_self_right.mono_right sb
      rw [mem_sigma,mh,mh]
      exact ⟨⟨union_subset sa (sb.trans sdiff_subset),
        by rw [card_union_of_disjoint dj,ca,cb]; omega,by rw [sum_union dj,za,zb,add_zero]⟩,
        ⟨subset_union_right,cb,zb⟩⟩
    · rintro ⟨c,b⟩ h
      rw [mem_sigma] at h
      obtain ⟨hc,hb⟩ := h
      obtain ⟨sc,cc,zc⟩ := mh.mp hc
      obtain ⟨sb,cb,zb⟩ := mh.mp hb
      rw [mem_sigma,mh,mh]
      exact ⟨⟨sdiff_subset.trans sc,
        by rw [card_sdiff_of_subset sb,cc,cb]; omega,by rw [sum_sdiff_eq_sub sb,zc,zb,sub_zero]⟩,
        ⟨fun i hi => mem_sdiff.mpr ⟨sc (sb hi),fun hh => (mem_sdiff.mp hh).2 hi⟩,cb,zb⟩⟩
    · rintro ⟨a,b⟩ h
      have sub : b ⊆ s \ a := (mh.mp (mem_sigma.mp h).2).1
      have e : (a ∪ b) \ b = a := by
        ext i
        simp only [mem_sdiff,mem_union]
        have : i ∈ b → i ∉ a := fun hi => (mem_sdiff.mp (sub hi)).2
        tauto
      simp [e]
    · rintro ⟨c,b⟩ h
      have sub : b ⊆ c := (mh.mp (mem_sigma.mp h).2).1
      simp [sdiff_union_of_subset sub]
  rw [card_sigma,card_sigma] at eq
  have t := congrArg (Nat.cast : ℕ → ZMod p) eq
  rw [Nat.cast_sum,Nat.cast_sum] at t
  have l (a) (ha : a ∈ A) : ((hits f (s \ a) (2*p)).card : ZMod p) = -1 := by
    obtain ⟨sa,ca,_⟩ := mh.mp ha
    have := card_sdiff_of_subset sa
    exact count2 f _ (by omega) (by omega) (fun b hb => no b (hb.trans sdiff_subset))
  have r (c) (hc : c ∈ C) : ((hits f c (2*p)).card : ZMod p) = -1 := by
    obtain ⟨sc,cc,_⟩ := mh.mp hc
    exact count2 f _ (by omega) (by omega) (fun b hb => no b (hb.trans sc))
  rw [sum_congr rfl l,sum_congr rfl r] at t
  simpa [A,C] using t

private lemma oddCase (hp : 2 < p) (f : ι → Pt p) (s : Finset ι) (hs : s.card = 4*p-3)
    (no : ∀ t ⊆ s, t.card = p → ∑ i ∈ t, f i ≠ 0) : False := by
  have a0 (t : Finset ι) (ht : t ∈ s.powerset) :
      ((t.card.choose p:ZMod p)-1)*weight f 0 t =
      weight f 0 t - (if t = ∅ then 2 else 0) := by
    rw [luc]
    have sub := mem_powerset.mp ht
    have le := card_le_card sub
    by_cases e : t = ∅
    · simp [weight,e]; ring
    rw [if_neg e]
    by_cases z : (t.card : ZMod p) = 0 ∧ ∑ i ∈ t, f i = 0
    · have ne : t.card ≠ 0 := by simpa using e
      have c := cases4 (by omega : t.card < 4*p) z.1
      have np : t.card ≠ p := fun he => no t sub he z.2
      have n3 : t.card ≠ 3*p := fun he => no3 f s no t sub he z.2
      rw [show t.card / p = 2 from Nat.div_eq_of_lt_le (by omega) (by omega)]
      push_cast
      ring
    simp [weight,z]
  have a1 (t : Finset ι) (ht : t ∈ s.powerset) :
      ((t.card.choose p:ZMod p)-1)*weight f 1 t =
      (if t.card = 3*p-1 ∧ ∑ i ∈ t, f i = 0 then 1 else 0) -
      (if t.card = p-1 ∧ ∑ i ∈ t, f i = 0 then 1 else 0) := by
    rw [luc]
    have le := card_le_card (mem_powerset.mp ht)
    by_cases z : ∑ i ∈ t, f i = 0
    · have ep := (Fact.out : p.Prime).odd_of_ne_two (by omega)
      by_cases h : t.card = p-1
      · have cast : 1 + (t.card : ZMod p) = 0 := by
          rw [← Nat.cast_one,← Nat.cast_add,show 1+t.card = p by omega,ZMod.natCast_self]
        have ev : Even t.card := by obtain ⟨k,hk⟩ := ep; exact ⟨k,by omega⟩
        rw [Nat.div_eq_of_lt (show t.card < p by omega),weight,ev.neg_one_pow,
          if_pos ⟨cast,z⟩,if_neg (fun l => (show t.card ≠ 3*p-1 by omega) l.1),if_pos ⟨h,z⟩]
        simp
      by_cases k : t.card = 3*p-1
      · have cast : 1 + (t.card : ZMod p) = 0 := by
          rw [← Nat.cast_one,← Nat.cast_add,show 1+t.card = 3*p by omega,Nat.cast_mul,ZMod.natCast_self,mul_zero]
        have ev : Even t.card := by obtain ⟨i,hi⟩ := ep; exact ⟨3*i+1,by omega⟩
        rw [show t.card / p = 2 from Nat.div_eq_of_lt_le (by omega) (by omega)]
        unfold weight
        rw [ev.neg_one_pow,if_pos ⟨cast,z⟩,if_pos ⟨k,z⟩,if_neg (fun l => h l.1)]
        push_cast
        ring
      by_cases l : t.card = 2*p-1
      · rw [show t.card / p = 1 from Nat.div_eq_of_lt_le (by omega) (by omega)]
        simp [h,k]
      have bad : 1 + (t.card : ZMod p) ≠ 0 := by
        intro e
        have := cases4 (p := p) (by omega : 1+t.card < 4*p) (by simpa using e)
        omega
      simp [weight,bad,h,k]
    simp [weight,z]
  have t := weighted f s hs.ge
  simp_rw [mul_sub] at t
  rw [sum_sub_distrib,sum_congr rfl a1,sum_congr rfl a0,sum_sub_distrib,sum_sub_distrib,
    sum_boole,sum_boole, sum_ite_eq',if_pos (by simp),zeroSum f s (by omega)] at t
  have eq := pairs f s hs no
  unfold hits at eq
  rw [eq] at t
  have z : ((2 : ℕ) : ZMod p) = 0 := by push_cast; linear_combination t
  exact hp.not_ge (Nat.le_of_dvd (by decide) ((ZMod.natCast_eq_zero_iff ..).mp z))

private lemma primeCase (f : ι → Pt p) (s : Finset ι) (hs : s.card = 4*p-3) :
    ∃ t ⊆ s, t.card = p ∧ ∑ i ∈ t, f i = 0 := by
  have hp := (Fact.out : p.Prime).two_le
  rcases hp.eq_or_lt with e | h
  · subst p
    have le : (univ : Finset (Pt 2)).card < s.card := by
      simp [Pt,Fintype.card_prod,ZMod.card,hs]
    obtain ⟨i,hi,j,hj,ne,eq⟩ := exists_ne_map_eq_of_card_lt_of_maps_to le
      (f := f) (fun _ _ => mem_univ _)
    refine ⟨{i,j},insert_subset hi (singleton_subset_iff.mpr hj),by simp [ne],?_⟩
    rw [sum_pair ne,eq]
    have z : (2:ZMod 2) = 0 := by simpa using ZMod.natCast_self 2
    simpa [two_smul] using (show (2:ZMod 2) • f j = 0 by rw [z,zero_smul])
  by_contra! no
  exact oddCase h f s hs no

private lemma intPair (a b : ι → ℤ) (n : ℕ) (t : Finset ι) :
    (∑ i ∈ t, ((a i : ZMod n),(b i : ZMod n))) = 0 ↔
      (n : ℤ) ∣ ∑ i ∈ t, a i ∧ (n : ℤ) ∣ ∑ i ∈ t, b i := by
  have e : (∑ i ∈ t, ((a i : ZMod n),(b i : ZMod n))) =
      (((∑ i ∈ t, a i : ℤ) : ZMod n),((∑ i ∈ t, b i : ℤ) : ZMod n)) := by
    induction t using Finset.induction_on with
    | empty => simp; rfl
    | @insert i t h ih => rw [sum_insert h,sum_insert h,sum_insert h,ih]; simp
  rw [e,Prod.mk_eq_zero,ZMod.intCast_zmod_eq_zero_iff_dvd,ZMod.intCast_zmod_eq_zero_iff_dvd]

private lemma ints (n : ℕ) (a b : ι → ℤ) (s : Finset ι) (hs : 4*n-3 ≤ s.card) :
    ∃ t ⊆ s, t.card = n ∧ (n : ℤ) ∣ ∑ i ∈ t, a i ∧ (n : ℤ) ∣ ∑ i ∈ t, b i := by
  induction n using Nat.prime_composite_induction generalizing ι with
  | zero => exact ⟨∅,by simp⟩
  | one =>
    obtain ⟨t,ht,he⟩ := exists_subset_card_eq (show 1 ≤ s.card by omega)
    exact ⟨t,ht,he,by simp⟩
  | prime p hp =>
    letI : Fact p.Prime := ⟨hp⟩
    obtain ⟨u,hu,cu⟩ := exists_subset_card_eq hs
    obtain ⟨t,ht,ct,zt⟩ := primeCase (p := p) (fun i => (a i,b i)) u cu
    exact ⟨t,ht.trans hu,ct,(intPair a b p t).mp zt⟩
  | composite m hm im n hn ine =>
    have blocks (k : ℕ) (hk : k ≤ 4*m-3) :
        ∃ B : Finset (Finset ι), B.card = k ∧ (↑B : Set (Finset ι)).Pairwise Disjoint ∧
          ∀ t ∈ B, t ⊆ s ∧ t.card = n ∧ (n : ℤ) ∣ ∑ i ∈ t, a i ∧ (n : ℤ) ∣ ∑ i ∈ t, b i := by
      induction k with
      | zero => exact ⟨∅,by simp⟩
      | succ k ih =>
        obtain ⟨B,cB,dB,hB⟩ := ih (by omega)
        have size : (B.biUnion (fun x => x)).card = k*n := by
          rw [card_biUnion dB,sum_const_nat (fun t ht => (hB t ht).2.1),cB]
        have left : 4*n-3 ≤ (s \ B.biUnion (fun x => x)).card := by
          have z := Nat.mul_le_mul_right n (show k+4 ≤ 4*m by omega)
          rw [Nat.add_mul,Nat.mul_assoc] at z
          apply le_trans _ (le_card_sdiff ..)
          rw [size]
          clear ih size hB dB cB
          omega
        obtain ⟨u,hu,cu,zu⟩ := ine a b _ left
        have dj (t) (ht : t ∈ B) : Disjoint u t :=
          sdiff_disjoint.mono hu (subset_biUnion_of_mem id ht)
        have nu : u ∉ B := fun e => by
          have := disjoint_self.mp (dj u e)
          simp [this] at cu
          omega
        refine ⟨insert u B,by simp [nu,cB],?_,?_⟩
        · rw [coe_insert,Set.pairwise_insert_of_symm]
          exact ⟨dB,fun t ht _ => dj t ht⟩
        · intro t ht
          rcases mem_insert.mp ht with rfl|h
          · exact ⟨hu.trans sdiff_subset,cu,zu⟩
          exact hB t h
    obtain ⟨B,cB,dB,hB⟩ := blocks (4*m-3) le_rfl
    obtain ⟨C,hC,cC,ca,cb⟩ := im (fun t => (∑ i ∈ t, a i) / n)
      (fun t => (∑ i ∈ t, b i) / n) B cB.ge
    have dc := dB.mono (coe_subset.mpr hC)
    have aux (v : ι → ℤ) (dv : ∀ t ∈ C, (n : ℤ) ∣ ∑ i ∈ t, v i)
        (d : (m : ℤ) ∣ ∑ t ∈ C, (∑ i ∈ t, v i) / n) :
        ((m*n : ℕ) : ℤ) ∣ ∑ i ∈ C.biUnion (fun x => x), v i := by
      rw [sum_biUnion dc,Nat.cast_mul,mul_comm,← Int.dvd_div_iff_mul_dvd (dvd_sum dv),Int.sum_div dv]
      exact d
    refine ⟨C.biUnion (fun x => x),biUnion_subset.mpr (fun t ht => (hB t (hC ht)).1),?_,
      aux a (fun t ht => (hB t (hC ht)).2.2.1) ca,aux b (fun t ht => (hB t (hC ht)).2.2.2) cb⟩
    rw [card_biUnion dc,sum_const_nat (fun t ht => (hB t (hC ht)).2.1),cC]

theorem problem8 (n : ℕ) (hn : 1 ≤ n)
    (f : Fin (4 * n - 3) → ZMod n × ZMod n) :
    ∃ s : Finset (Fin (4 * n - 3)),
      s.card = n ∧ ∑ i ∈ s, f i = 0 := by
  let a := fun i => ((f i).1.val : ℤ)
  let b := fun i => ((f i).2.val : ℤ)
  obtain ⟨t,_,ct,dt⟩ := ints n a b univ (by simp)
  haveI : NeZero n := ⟨by omega⟩
  exact ⟨t,ct,by simpa [a,b] using (intPair a b n t).mpr dt⟩

#print axioms problem8

#print axioms problem8
#check @problem8
