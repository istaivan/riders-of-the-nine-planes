// Copyright (c) 2026 Douglas P. Stoothoff.
//
// RiderKernelLibrary.h — Blueprint access to the shared C99 rules kernel.
//
// Designers get the exact same numbers the browser build uses, from Blueprint,
// with no chance of a re-implementation drifting. Every node here is a thin
// pass-through to Private/rider_kernel.c.

#pragma once

#include "CoreMinimal.h"
#include "Kismet/BlueprintFunctionLibrary.h"
#include "RiderKernel.h"
#include "RiderKernelLibrary.generated.h"

UCLASS()
class RIDERNINEPLANES_API URiderKernelLibrary : public UBlueprintFunctionLibrary
{
	GENERATED_BODY()

public:
	/** Kernel ABI version. Must equal the web build's; 75 for game v0.75. */
	UFUNCTION(BlueprintPure, Category = "Rider|Kernel")
	static int32 KernelVersion() { return (int32)rk_version(); }

	/** Which backend answered — always "native" here; the web says wasm/twin. */
	UFUNCTION(BlueprintPure, Category = "Rider|Kernel")
	static FString KernelBackend() { return TEXT("native"); }

	// ---- momentum ---------------------------------------------------------

	/** Advance momentum by one stride. bSameHeading = the rider held the line. */
	UFUNCTION(BlueprintPure, Category = "Rider|Momentum")
	static int32 StepMomentum(ERiderGait Gait, int32 Momentum, int32 MomMax, bool bSameHeading)
	{
		return rk_step_momentum((int)Gait, Momentum, MomMax, bSameHeading ? 1 : 0);
	}

	UFUNCTION(BlueprintPure, Category = "Rider|Momentum")
	static int32 GaitGain(ERiderGait Gait, int32 Momentum)
	{
		return rk_gait_gain((int)Gait, Momentum);
	}

	// ---- the arcana triangle ----------------------------------------------

	/** +1 advantage, -1 disadvantage, 0 neutral. */
	UFUNCTION(BlueprintPure, Category = "Rider|Arcana")
	static int32 ArcanaMatch(ERiderArcana Attacker, ERiderArcana Defender)
	{
		return rk_arcana_match((int)Attacker, (int)Defender);
	}

	/** The damage multiplier in permille: 1250 / 1000 / 800. */
	UFUNCTION(BlueprintPure, Category = "Rider|Arcana")
	static int32 ArcanaPermille(ERiderArcana Attacker, ERiderArcana Defender)
	{
		return (int32)rk_arcana_permille((int)Attacker, (int)Defender);
	}

	// ---- damage -----------------------------------------------------------

	UFUNCTION(BlueprintPure, Category = "Rider|Combat")
	static int32 ChargeDamage(int32 Momentum, int32 SpellPow, ERiderArcana Attacker, ERiderArcana Defender)
	{
		return rk_charge_damage(Momentum, SpellPow, (int)Attacker, (int)Defender);
	}

	UFUNCTION(BlueprintPure, Category = "Rider|Combat")
	static int32 TrampleDamage(int32 Momentum, ERiderArcana Attacker, ERiderArcana Defender)
	{
		return rk_trample_damage(Momentum, (int)Attacker, (int)Defender);
	}

	/** Standing still doubles what you take. The whole risk model, in one call. */
	UFUNCTION(BlueprintPure, Category = "Rider|Combat")
	static int32 IncomingDamage(int32 Raw, int32 Momentum)
	{
		return rk_incoming_damage(Raw, Momentum);
	}

	// ---- progression ------------------------------------------------------

	UFUNCTION(BlueprintPure, Category = "Rider|Progression")
	static int32 XpToNext(int32 Level) { return rk_xp_to_next(Level); }

	UFUNCTION(BlueprintPure, Category = "Rider|Progression")
	static int32 KillScore(int32 EnemyXp, int32 Depth, int32 Momentum)
	{
		return rk_kill_score(EnemyXp, Depth, Momentum);
	}

	UFUNCTION(BlueprintPure, Category = "Rider|Progression")
	static int32 PlaneClearScore(int32 Depth, int32 Kills, int32 Grazes)
	{
		return rk_plane_clear_score(Depth, Kills, Grazes);
	}

	// ---- world ------------------------------------------------------------

	UFUNCTION(BlueprintPure, Category = "Rider|World")
	static int32 EnemyCount(int32 Depth, int32 DensityPermille)
	{
		return rk_enemy_count(Depth, (unsigned int)FMath::Max(0, DensityPermille));
	}

	UFUNCTION(BlueprintPure, Category = "Rider|World")
	static int32 PlaneCount() { return (int32)rk_plane_count(); }

	UFUNCTION(BlueprintPure, Category = "Rider|World")
	static int32 MountCount() { return (int32)rk_mount_count(); }

	// ---- the Seal ---------------------------------------------------------

	/** The speed a ward yields to at this depth. 2,2,3,3,4,4,5,5,6. */
	UFUNCTION(BlueprintPure, Category = "Rider|Seal")
	static int32 WardThreshold(int32 Depth) { return rk_ward_threshold(Depth); }

	/** Whether a charge at this speed loosens this depth's stanchion. */
	UFUNCTION(BlueprintPure, Category = "Rider|Seal")
	static bool WardBreaks(int32 Depth, int32 Momentum)
	{
		return rk_ward_breaks(Depth, Momentum) != 0;
	}
};
