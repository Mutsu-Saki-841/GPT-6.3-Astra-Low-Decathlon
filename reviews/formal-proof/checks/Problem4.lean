import Mathlib.Analysis.SpecialFunctions.Log.NegMulLog
import Mathlib.Data.Finset.Powerset
import Mathlib.Tactic.LinearCombination
open Finset Real
variable {α : Type*} [DecidableEq α]

set_option maxHeartbeats 600000
private lemma entropy (a b : ℝ) (hb : 0 ≤ b) (hab : b ≤ a) :
    a*log a + b*log b + 2*b*log 2 ≤ (a+b)*log (a+b) := by
  by_cases z : b = 0
  · simp [z]
  have t : 0 < a+b := by linarith [lt_of_le_of_ne hb (Ne.symm z)]
  let u := (a-b)/(a+b)
  let v := 2*b/(a+b)
  have hu : 0 ≤ u := div_nonneg (by linarith) t.le
  have hv : 0 ≤ v := div_nonneg (by linarith) t.le
  have uv : u+v = 1 := by unfold u v; field_simp; ring
  have e : v*((a+b)/2) = b := by unfold v; field_simp
  have f : u*(a+b)+v*((a+b)/2) = a := by rw [e]; unfold u; field_simp; ring
  have aux := convexOn_mul_log.2 (x := a+b) (y := (a+b)/2) t.le
    (show 0 ≤ (a+b)/2 by positivity) hu hv uv
  have aux' := convexOn_mul_log.2 (x := 0) (y := (a+b)/2) (show (0:ℝ) ≤ 0 from le_rfl)
    (show 0 ≤ (a+b)/2 by positivity) hu hv uv
  simp only [smul_eq_mul, f,mul_zero,zero_add,e, log_div t.ne' (by norm_num : (2:ℝ) ≠ 0)] at aux aux'
  rw [← mul_assoc, show u*(a+b) = a-b by linarith, ← mul_assoc v,e] at aux
  rw [← mul_assoc v,e] at aux'
  rw [sub_add_cancel] at aux
  linarith

private lemma upper (s : Finset α) (B : Finset (Finset α))
    (up : ∀ x ∈ s, ∀ b ∈ B, insert x b ∈ B) :
    2*(∑ b ∈ B, ((s \ b).card : ℝ))*log 2 ≤ B.card * log B.card := by
  induction s using Finset.induction_on generalizing B with
  | empty =>
    simp only [empty_sdiff,card_empty,Nat.cast_zero,sum_const_zero,mul_zero,zero_mul]
    by_cases z : B.card = 0
    · simp [z]
    exact mul_nonneg (by positivity) (log_nonneg (by exact_mod_cast (show 1 ≤ B.card by omega)))
  | @insert x s hx ih =>
    let C := B.filter fun b => x ∈ b
    let D := B.filter fun b => x ∉ b
    have c := ih C (by
      intro y hy b hb
      obtain ⟨m,n⟩ := mem_filter.mp hb
      exact mem_filter.mpr ⟨up y (mem_insert_of_mem hy) b m,mem_insert_of_mem n⟩)
    have d := ih D (by
      intro y hy b hb
      obtain ⟨m,n⟩ := mem_filter.mp hb
      exact mem_filter.mpr ⟨up y (mem_insert_of_mem hy) b m,by simp [n,show x ≠ y by grind]⟩)
    have dc : D.card ≤ C.card := by
      apply card_le_card_of_injOn (insert x)
      · intro b hb
        exact mem_filter.mpr ⟨up x (mem_insert_self ..) b (mem_filter.mp hb).1,mem_insert_self ..⟩
      · intro b hb a ha e
        have := congrArg (fun t : Finset α => t.erase x) e
        simpa [(mem_filter.mp hb).2,(mem_filter.mp ha).2] using this
    have en := entropy C.card D.card (by positivity) (by exact_mod_cast dc)
    have cd : C.card + D.card = B.card := card_filter_add_card_filter_not _
    rw [← Nat.cast_add,cd] at en
    rw [← sum_filter_add_sum_filter_not B (fun b => x ∈ b)]
    have ec : ∀ b ∈ C, ((insert x s \ b).card : ℝ) = (s \ b).card :=
      fun b hb => by rw [insert_sdiff_of_mem s (mem_filter.mp hb).2]
    have ed : ∀ b ∈ D, ((insert x s \ b).card : ℝ) = (s \ b).card + (1 : ℝ) := by
      intro b hb
      rw [insert_sdiff_of_notMem s (mem_filter.mp hb).2,card_insert_of_notMem (by simp [hx])]
      simp
    rw [sum_congr (s₁ := C) rfl ec, sum_congr (s₁ := D) rfl ed,sum_add_distrib]
    simp only [sum_const,nsmul_eq_mul,mul_one]
    linarith

private lemma rise (A : Finset (Finset α)) (h : ∀ a ∈ A, ∀ b ∈ A, a ∪ b ∈ A)
    (s : Finset α) : ∃ f : Finset α → Finset α,
      (∀ a ∈ A, a ⊆ f a ∧ f a ⊆ a ∪ s) ∧
      (∀ a ∈ A, ∀ b ∈ A, b ⊆ f a → b ⊆ a) ∧
      (∀ a ∈ A, ∀ b ∈ A.image f, b ∪ a ∈ A.image f) ∧
      (∀ y ∈ s, ∀ b ∈ A.image f, insert y b ∈ A.image f) := by
  induction s using Finset.induction_on with
  | empty => exact ⟨id,by simp,by simp,by simpa using fun a ha b hb => h b hb a ha,by simp⟩
  | @insert x s hx ih =>
    obtain ⟨f,lo,sep,un,up⟩ := ih
    let B := A.image f
    let g := fun b : Finset α => if insert x b ∈ B then b else insert x b
    have ins (b) (hb : b ∈ B) : insert x b ∈ B.image g := by
      by_cases m : insert x b ∈ B
      · exact mem_image.mpr ⟨_,m,by simp [g,m]⟩
      exact mem_image.mpr ⟨_,hb,by simp [g,m]⟩
    have keep (b) (hb : b ∈ B) (hi : insert x b ∈ B) : b ∈ B.image g :=
      mem_image.mpr ⟨_,hb,by simp [g,hi]⟩
    have lift (k : Finset α → Finset α) (hk : ∀ b ∈ B, k b ∈ B)
        (e : ∀ b, k (insert x b) = insert x (k b)) :
        ∀ b ∈ B.image g, k b ∈ B.image g := by
      intro b hb
      obtain ⟨c,hc,rfl⟩ := mem_image.mp hb
      unfold g
      split
      next m => exact keep _ (hk c hc) (e c ▸ hk _ m)
      next => rw [e]; exact ins _ (hk c hc)
    refine ⟨g ∘ f, ?_, ?_, ?_, ?_⟩
    · intro a ha
      have := lo a ha
      simp only [Function.comp_apply,g]
      have sub : f a ⊆ a ∪ insert x s := fun y hy => by
        have := mem_union.mp (this.2 hy)
        simp; tauto
      split
      · exact ⟨this.1,sub⟩
      exact ⟨this.1.trans (subset_insert ..),insert_subset (by simp) sub⟩
    · intro a ha b hb sub
      apply sep a ha b hb
      simp only [Function.comp_apply,g] at sub
      split at sub
      · exact sub
      next m =>
        by_cases e : x ∈ b
        · have eq : f a ∪ b = insert x (f a) := by
            apply Subset.antisymm (union_subset (subset_insert ..) sub)
            exact insert_subset (mem_union_right _ e) subset_union_left
          exact (m (eq ▸ un b hb (f a) (mem_image_of_mem _ ha))).elim
        intro y hy
        exact (mem_insert.mp (sub hy)).resolve_left (fun he => e (he ▸ hy))
    · rw [← image_image]
      intro a ha
      exact lift (· ∪ a) (un a ha) (by intro b; ext; simp)
    · rw [← image_image]
      intro y hy
      rcases mem_insert.mp hy with rfl|m
      · intro b hb
        obtain ⟨c,hc,rfl⟩ := mem_image.mp hb
        simp only [g]
        split <;> simpa only [insert_idem] using ins c hc
      exact lift (insert y) (up y m) (fun b => insert_comm ..)

theorem problem4 {α : Type*} [DecidableEq α]
    (A : Finset (Finset α)) (hA : A.Nonempty)
    (hunion : ∀ a ∈ A, ∀ b ∈ A, a ∪ b ∈ A) :
    A.card ^ A.card ≤ 2 ^ (2 * ∑ a ∈ A, a.card) := by
  let s := A.biUnion id
  have sub (a) (ha : a ∈ A) : a ⊆ s := fun _ h => mem_biUnion.mpr ⟨a,ha,h⟩
  obtain ⟨f,lo,sep,_,up⟩ := rise A hunion s
  have fs (a) (ha : a ∈ A) : f a ⊆ s := (lo a ha).2.trans (union_subset (sub a ha) (by rfl))
  have inj : Set.InjOn f ↑A := by
    intro a ha b hb e
    exact Subset.antisymm (sep b hb a ha (e ▸ (lo a ha).1))
      (sep a ha b hb (e.symm ▸ (lo b hb).1))
  have u := upper s (A.image f) up
  rw [sum_image inj,card_image_of_injOn inj] at u
  let I := fun a => ((f a \ a).powerset).image (fun t => a ∪ t)
  have spec (a) (ha : a ∈ A) (c) (hc : c ∈ I a) : a ⊆ c ∧ c ⊆ f a := by
    obtain ⟨t,ht,rfl⟩ := mem_image.mp hc
    exact ⟨subset_union_left,union_subset (lo a ha).1 ((mem_powerset.mp ht).trans sdiff_subset)⟩
  have dis : (↑A : Set (Finset α)).PairwiseDisjoint I := by
    intro a ha b hb ne
    apply disjoint_left.mpr
    intro c ca cb
    obtain ⟨ac,cf⟩ := spec a ha c ca
    obtain ⟨bc,cg⟩ := spec b hb c cb
    exact ne (Subset.antisymm (sep b hb a ha (ac.trans cg)) (sep a ha b hb (bc.trans cf)))
  have cnt (a) : (I a).card = 2^(f a \ a).card := by
    unfold I
    rw [card_image_of_injOn,card_powerset]
    intro t ht v hv e
    change a ∪ t = a ∪ v at e
    have h1 := mem_powerset.mp ht
    have h2 := mem_powerset.mp hv
    ext x
    constructor
    · intro m
      exact (mem_union.mp (e ▸ mem_union_right a m : x ∈ a ∪ v)).resolve_left (mem_sdiff.mp (h1 m)).2
    · intro m
      exact (mem_union.mp (e.symm ▸ mem_union_right a m : x ∈ a ∪ t)).resolve_left (mem_sdiff.mp (h2 m)).2
  have tot : (∑ a ∈ A, (2 : ℝ)^(f a \ a).card) ≤ 2^s.card := by
    have t : A.biUnion I ⊆ s.powerset := by
      intro c hc
      obtain ⟨a,ha,hc⟩ := mem_biUnion.mp hc
      exact mem_powerset.mpr ((spec a ha c hc).2.trans (fs a ha))
    have b := card_le_card t
    rw [card_biUnion dis,card_powerset] at b
    simp_rw [cnt] at b
    exact_mod_cast b
  have m : 0 < (A.card : ℝ) := by exact_mod_cast card_pos.mpr hA
  let w := (A.card : ℝ) / 2^s.card
  have wp : 0 < w := by unfold w; positivity
  have g : (∑ a ∈ A, (log A.card - (a.card : ℝ)*log 2 -
      ((s \ f a).card : ℝ)*log 2)) ≤ ∑ a ∈ A, (w*2^(f a \ a).card - 1) := by
    apply sum_le_sum
    intro a ha
    apply le_trans _ (log_le_sub_one_of_pos (mul_pos wp (by positivity)))
    rw [log_mul wp.ne' (by positivity),log_pow]
    unfold w
    rw [log_div m.ne' (by positivity),log_pow,card_sdiff_of_subset (fs a ha),
      card_sdiff_of_subset (lo a ha).1,Nat.cast_sub (card_le_card (fs a ha)),
      Nat.cast_sub (card_le_card (lo a ha).1)]
    exact le_of_eq (by ring)
  rw [sum_sub_distrib,sum_sub_distrib,sum_sub_distrib,← sum_mul,← sum_mul,← mul_sum] at g
  simp only [sum_const,nsmul_eq_mul,mul_one] at g
  have wt := mul_le_mul_of_nonneg_left tot wp.le
  rw [show w*2^s.card = (A.card : ℝ) by unfold w; field_simp] at wt
  suffices (A.card : ℝ)^A.card ≤ (2:ℝ)^(2*∑ a ∈ A, a.card) by exact_mod_cast this
  apply (log_le_log_iff (by positivity) (by positivity)).mp
  rw [log_pow,log_pow]
  push_cast
  linarith

#print axioms problem4

#print axioms problem4
#check @problem4
