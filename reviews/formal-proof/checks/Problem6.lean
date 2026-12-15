import Mathlib.Analysis.Normed.Module.FiniteDimension
import Mathlib.Analysis.Complex.Basic
import Mathlib.LinearAlgebra.Matrix.Rank
import Mathlib.LinearAlgebra.Dual.Lemmas
import Mathlib.Tactic.LinearCombination
import Mathlib.LinearAlgebra.FreeModule.Finite.Matrix
open Module LinearMap Filter Topology

set_option maxHeartbeats 1500000
set_option maxRecDepth 4000
variable {V : Type} [NormedAddCommGroup V] [NormedSpace ℂ V] [FiniteDimensional ℂ V]
variable {E : Type} [AddCommGroup E] [Module ℂ E] [FiniteDimensional ℂ E]

private lemma lower {W : Type} [NormedAddCommGroup W] [NormedSpace ℂ W] [FiniteDimensional ℂ W]
    (A B : W →ₗ[ℂ] V) :
    ∃ t : ℂ, t ≠ 0 ∧ finrank ℂ A.range ≤ finrank ℂ (A + t • B).range := by
  let f := fun t : ℂ => toContinuousLinearMap A + t • toContinuousLinearMap B
  have c : Continuous f := by unfold f; fun_prop
  have ev : ∀ᶠ t in 𝓝[≠] (0:ℂ), ↑(finrank ℂ A.range) ≤ (f t : W →ₗ[ℂ] V).rank := by
    apply (c.continuousAt.continuousWithinAt.eventually
      ((isOpen_setOfPred_nat_le_rank _).eventually_mem ?_))
    simp only [Set.mem_setOf_eq,f,zero_smul,add_zero]
    change ↑(finrank ℂ A.range) ≤ Module.rank ℂ A.range
    exact (finrank_eq_rank ..).le
  obtain ⟨t,ht,h⟩ := (eventually_mem_nhdsWithin.and ev).exists
  refine ⟨t,ht,?_⟩
  change ↑(finrank ℂ A.range) ≤ Module.rank ℂ (A + t • B).range at h
  rw [← finrank_eq_rank] at h
  exact_mod_cast h

private lemma chain (L : E →ₗ[ℂ] (V →ₗ[ℂ] V)) (a : E)
    (maxi : ∀ b, finrank ℂ (L b).range ≤ finrank ℂ (L a).range)
    (b : E) (x : V) (hx : L a x = 0) :
    L b x ∈ (L a).range ∧
    ∀ y, L a y = L b x → L b y ∈ (L a).range ∧
    ∀ z, L a z = L b y → L b z ∈ (L a).range := by
  let A := L a
  let B := L b
  let P := fun v : V => ∀ t : ℂ, t ≠ 0 → v ∈ (A + t • B).range
  have step (v) (h : P v) : v ∈ A.range := by
    let g := (LinearMap.id : ℂ →ₗ[ℂ] ℂ).smulRight v
    obtain ⟨t,ht,le⟩ := lower (A.coprod g) (B.coprod 0)
    have eq : A.coprod g + t • B.coprod 0 = (A+t • B).coprod g := by
      apply LinearMap.ext; intro p; simp [add_right_comm]
    have sub : g.range ≤ (A+t • B).range := by
      rintro _ ⟨u,rfl⟩
      exact Submodule.smul_mem _ u (h t ht)
    rw [eq,range_coprod,range_coprod,sup_eq_left.mpr sub] at le
    have m := maxi (a+t • b)
    rw [map_add,map_smul] at m
    have eq' : A.range = A.range ⊔ g.range :=
      Submodule.eq_of_le_of_finrank_le le_sup_left (le.trans m)
    rw [eq']
    exact (show g.range ≤ A.range ⊔ g.range from le_sup_right) ⟨1,by simp [g]⟩
  have nextP (y : V) (h : P (A y)) : P (B y) := by
    intro t ht
    have m := (A+t • B).range.sub_mem (mem_range_self (A+t • B) y) (h t ht)
    simp only [LinearMap.add_apply,LinearMap.smul_apply,add_sub_cancel_left] at m
    simpa [ht] using (A+t • B).range.smul_mem t⁻¹ m
  have px := nextP x (by rw [show A x = 0 from hx]; exact fun _ _ => Submodule.zero_mem _)
  refine ⟨step _ px,fun y hy => ?_⟩
  have py := nextP y (by change P (L a y); rw [hy]; exact px)
  exact ⟨step _ py,fun z hz => step _ (nextP z (by change P (L a z); rw [hz]; exact py))⟩

private lemma dimBound (L : E →ₗ[ℂ] (V →ₗ[ℂ] V)) (inj : Function.Injective L) (a : E)
    (maxi : ∀ b, finrank ℂ (L b).range ≤ finrank ℂ (L a).range) :
    finrank ℂ E ≤ finrank ℂ V * finrank ℂ (L a).range ∧
    (finrank ℂ E = finrank ℂ V * finrank ℂ (L a).range →
      (∀ b, (L b).range ≤ (L a).range) ∨ (∀ b, (L a).ker ≤ (L b).ker)) := by
  let A := L a
  let K := A.ker
  let U := A.range
  obtain ⟨J,hJ⟩ := A.rangeRestrict.exists_rightInverse_of_surjective A.range_rangeRestrict
  have aj (u : U) : A (J u) = u := congrArg Subtype.val (LinearMap.congr_fun hJ u)
  let D : Submodule ℂ U := {
    carrier := {u | ∀ b, K ≤ (L b).ker → L b (J u) ∈ U}
    zero_mem' := by simp
    add_mem' := by
      intro x y hx hy b hb
      rw [map_add,map_add]
      exact U.add_mem (hx b hb) (hy b hb)
    smul_mem' := by
      intro c x hx b hb
      rw [map_smul,map_smul]
      exact U.smul_mem c (hx b hb) }
  have good (b : E) (x : K) : ∃ u : D, u.val.val = L b x := by
    have t := chain L a maxi b x x.property
    let u : U := ⟨L b x,t.1⟩
    have e : L a (J u) = L b x := aj u
    refine ⟨⟨u,?_⟩,rfl⟩
    intro c hc
    have h : L a (J u) = L (b+c) x := by
      rw [map_add,LinearMap.add_apply,show L c x = 0 from hc x.property,add_zero,e]
    have m := ((chain L a maxi (b+c) x x.property).2 _ h).1
    rw [map_add,LinearMap.add_apply] at m
    simpa using U.sub_mem m (t.2 _ e).1
  choose f hf using good
  let F : E →ₗ[ℂ] (K →ₗ[ℂ] D) := {
    toFun := fun b => {
      toFun := f b
      map_add' := by intro x y; apply Subtype.ext; apply Subtype.ext; simp [hf]
      map_smul' := by intro c x; apply Subtype.ext; apply Subtype.ext; simp [hf] }
    map_add' := by
      intro b c; apply LinearMap.ext; intro x; apply Subtype.ext; apply Subtype.ext
      change (f (b+c) x).val.val = (f b x).val.val + (f c x).val.val
      simp [hf]
    map_smul' := by
      intro c b; apply LinearMap.ext; intro x; apply Subtype.ext; apply Subtype.ext
      change (f (c • b) x).val.val = c • (f b x).val.val
      simp [hf] }
  have kill (b : F.ker) : K ≤ (L b.val).ker := by
    intro x hx
    have e : f b.val ⟨x,hx⟩ = 0 := LinearMap.congr_fun (mem_ker.mp b.property) ⟨x,hx⟩
    exact mem_ker.mpr ((hf b.val ⟨x,hx⟩).symm.trans (by rw [e]; rfl))
  have factor (b : F.ker) (x : V) : L b.val (J (A.rangeRestrict x)) = L b.val x := by
    apply sub_eq_zero.mp
    rw [← map_sub]
    apply kill b
    exact mem_ker.mpr (by rw [map_sub,aj]; exact sub_self _)
  let G : F.ker →ₗ[ℂ] ((U ⧸ D) →ₗ[ℂ] (V ⧸ U)) := {
    toFun := fun b => D.liftQ (U.mkQ.comp ((L b.val).comp J)) (by
      intro u hu
      exact mem_ker.mpr ((Submodule.Quotient.mk_eq_zero U).mpr (hu _ (kill b))))
    map_add' := by
      intro b c; apply LinearMap.ext; intro x
      obtain ⟨u,rfl⟩ := D.mkQ_surjective x
      change U.mkQ (L (b.val+c.val) (J u)) = U.mkQ (L b.val (J u)) + U.mkQ (L c.val (J u))
      simp
    map_smul' := by
      intro c b; apply LinearMap.ext; intro x
      obtain ⟨u,rfl⟩ := D.mkQ_surjective x
      change U.mkQ (L (c • b.val) (J u)) = c • U.mkQ (L b.val (J u))
      simp }
  have small (b : G.ker) (u : U) : L b.val.val (J u) ∈ U :=
    (Submodule.Quotient.mk_eq_zero U).mp (LinearMap.congr_fun (mem_ker.mp b.property) (D.mkQ u))
  let H : G.ker →ₗ[ℂ] (U →ₗ[ℂ] U) := {
    toFun := fun b => ((L b.val.val).comp J).codRestrict U (small b)
    map_add' := by
      intro b c; apply LinearMap.ext; intro u; apply Subtype.ext
      change L (b.val.val+c.val.val) (J u) = L b.val.val (J u) + L c.val.val (J u)
      simp
    map_smul' := by
      intro c b; apply LinearMap.ext; intro u; apply Subtype.ext
      change L (c • b.val.val) (J u) = c • L b.val.val (J u)
      simp }
  have hi : Function.Injective H := by
    intro b c e
    apply Subtype.ext; apply Subtype.ext; apply inj; apply LinearMap.ext; intro x
    rw [← factor b.val x,← factor c.val x]
    exact congrArg Subtype.val (LinearMap.congr_fun e (A.rangeRestrict x))
  have f1 := F.range.finrank_le
  have f2 := G.range.finrank_le
  have f3 := finrank_le_finrank_of_injective hi
  have idim : finrank ℂ (K →ₗ[ℂ] D) + finrank ℂ ((U ⧸ D) →ₗ[ℂ] (V ⧸ U)) +
      finrank ℂ (U →ₗ[ℂ] U) = finrank ℂ V * finrank ℂ U := by
    rw [finrank_linearMap,finrank_linearMap,finrank_linearMap]
    have h1 : finrank ℂ U + finrank ℂ K = finrank ℂ V := A.finrank_range_add_finrank_ker
    have h2 := U.finrank_quotient_add_finrank
    have h3 := D.finrank_quotient_add_finrank
    have eq : finrank ℂ (V ⧸ U) = finrank ℂ K := by omega
    rw [eq,← h1,← h3]
    ring
  change finrank ℂ E ≤ finrank ℂ V * finrank ℂ U ∧ (finrank ℂ E = finrank ℂ V * finrank ℂ U → _)
  have f4 := LinearMap.finrank_range_add_finrank_ker (K := ℂ) (V := E) (V₂ := K →ₗ[ℂ] D) F
  have f5 := LinearMap.finrank_range_add_finrank_ker (K := ℂ) (V := F.ker) (V₂ := (U ⧸ D) →ₗ[ℂ] (V ⧸ U)) G
  constructor
  · omega
  intro eq
  have sur := (LinearMap.injective_iff_surjective_of_finrank_eq_finrank
    (f := H) (by omega)).mp hi
  have full (b : E) (x : V) (hx : A x = 0) (ne : L b x ≠ 0) : (L b).range ≤ U := by
    have t := chain L a maxi b x hx
    obtain ⟨y,hy⟩ := t.1
    obtain ⟨z,hz⟩ := (t.2 y hy).1
    let u : U := ⟨L b x,y,hy⟩
    have un : u ≠ 0 := fun e => ne (congrArg Subtype.val e)
    obtain ⟨φ,hφ⟩ := Module.exists_dual_forall_apply_eq_one
      ((linearIndepOn_singleton_iff (R := ℂ) (v := fun _ : Unit => u) (i := ())).mpr un)
    rintro _ ⟨w,rfl⟩
    obtain ⟨c,hc⟩ := sur (φ.smulRight (A.rangeRestrict w))
    let d := c.val.val
    have dc : L d x = 0 := kill c.val hx
    have dy : L d y = A w := by
      rw [← factor c.val y]
      have e : A.rangeRestrict y = u := Subtype.ext hy
      rw [e]
      have l := LinearMap.congr_fun hc u
      rw [smulRight_apply,show φ u = 1 from hφ () (by simp),one_smul] at l
      exact congrArg Subtype.val l
    have e1 : L a y = L (b+d) x := by simp [hy,dc]
    have e2 : L a (z+w) = L (b+d) y := by
      change A (z+w) = _
      rw [map_add,show A z = L b y from hz,map_add,LinearMap.add_apply,dy]
    have h := ((chain L a maxi (b+d) x hx).2 y e1).2 _ e2
    rw [map_add L,LinearMap.add_apply] at h
    have h' : L d (z+w) ∈ U := by
      rw [← factor c.val (z+w)]
      exact small c _
    have h'' := U.sub_mem h h'
    rw [add_sub_cancel_right,map_add] at h''
    simpa using U.sub_mem h'' ((t.2 _ hy).2 _ hz)
  by_cases fixed : ∀ b, K ≤ (L b).ker
  · exact Or.inr fixed
  left
  obtain ⟨b,hb⟩ := not_forall.mp fixed
  obtain ⟨x,hx,ne⟩ := Set.not_subset.mp hb
  have nb : L b x ≠ 0 := ne
  intro c
  by_cases h : L c x = 0
  · have t := full (b+c) x hx (by simp [h,nb])
    rintro _ ⟨w,rfl⟩
    have m := t (mem_range_self (L (b+c)) w)
    rw [map_add,LinearMap.add_apply] at m
    simpa only [add_sub_cancel_left] using U.sub_mem m (full b x hx nb (mem_range_self _ w))
  exact full c x hx h

theorem problem6 (n r : ℕ) (hr : r ≤ n)
    (S : Submodule ℂ (Matrix (Fin n) (Fin n) ℂ))
    (hS : ∀ A ∈ S, A.rank ≤ r) :
    Module.finrank ℂ S ≤ n * r ∧ (Module.finrank ℂ S = n * r →
      (∃ U : Submodule ℂ (Fin n → ℂ), Module.finrank ℂ U = r ∧
        ∀ A ∈ S, LinearMap.range A.mulVecLin ≤ U) ∨
      (∃ W : Submodule ℂ (Fin n → ℂ), Module.finrank ℂ W = n - r ∧
        ∀ A ∈ S, W ≤ LinearMap.ker A.mulVecLin)) := by
  classical
  let L := (Matrix.toLin' (R := ℂ) (m := Fin n) (n := Fin n)).toLinearMap.comp S.subtype
  have inj : Function.Injective L := Matrix.toLin'.injective.comp Subtype.val_injective
  let P := fun k => ∃ a : S, finrank ℂ (L a).range = k
  have bd (a : S) : finrank ℂ (L a).range ≤ r := hS _ a.property
  obtain ⟨a,ha⟩ := Nat.findGreatest_spec (P := P) (bd 0) ⟨0,rfl⟩
  have maxi (b : S) : finrank ℂ (L b).range ≤ finrank ℂ (L a).range := by
    rw [ha]
    exact Nat.le_findGreatest (bd b) ⟨b,rfl⟩
  obtain ⟨le,cl⟩ := dimBound L inj a maxi
  rw [finrank_pi,Fintype.card_fin] at le cl
  refine ⟨le.trans (Nat.mul_le_mul_left n (bd a)),fun eq => ?_⟩
  have h : finrank ℂ (L a).range = r := by
    apply le_antisymm (bd a)
    by_contra! h
    exact (Nat.mul_lt_mul_of_pos_left h (by omega : 0 < n)).not_ge (eq ▸ le)
  rcases cl (by rw [eq,h]) with u|w
  · exact Or.inl ⟨_,h,fun B hb => u ⟨B,hb⟩⟩
  · refine Or.inr ⟨(L a).ker,?_,fun B hb => w ⟨B,hb⟩⟩
    have t := (L a).finrank_range_add_finrank_ker
    rw [finrank_pi,Fintype.card_fin,h] at t
    omega

#print axioms problem6

#print axioms problem6
#check @problem6
