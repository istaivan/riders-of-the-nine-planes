// Copyright (c) 2026 Douglas P. Stoothoff.
//
// RiderKernel.h — the C++ face of the shared C99 rules kernel.
//
// Private/rider_kernel.c is a VERBATIM copy of tools/wasm/rider_kernel.c, the
// same translation unit the browser compiles to wasm32. Declaring it here with
// C linkage means the native game and the web game compute momentum, the
// arcana triangle, damage, score and the Seal's ward thresholds with literally
// the same code — there is no "port" of the rules to keep in sync.
//
// tools/wasm/test_rider_kernel.mjs proves the wasm build and the JS twin agree
// across 10,482 checks; this header is the third consumer of the same source.

#pragma once

#include "CoreMinimal.h"

extern "C" {
	unsigned int rk_version(void);

	// Momentum / gait
	int rk_gait_gain(int Gait, int Momentum);
	int rk_gait_loss(int Gait, int Momentum);
	int rk_step_momentum(int Gait, int Momentum, int MomMax, int bSameHeading);

	// The arcana triangle
	int rk_arcana_match(int Attacker, int Defender);
	unsigned int rk_arcana_permille(int Attacker, int Defender);

	// Damage
	int rk_charge_damage(int Momentum, int SpellPow, int AttackerArcana, int DefenderArcana);
	int rk_trample_damage(int Momentum, int AttackerArcana, int DefenderArcana);
	int rk_incoming_damage(int Raw, int Momentum);

	// Progression
	int rk_xp_to_next(int Level);
	int rk_kill_score(int EnemyXp, int Depth, int Momentum);
	int rk_plane_clear_score(int Depth, int Kills, int Grazes);

	// World constants
	unsigned int rk_map_width(void);
	unsigned int rk_map_height(void);
	unsigned int rk_plane_count(void);
	unsigned int rk_mount_count(void);
	unsigned int rk_secret_permille(void);
	int rk_enemy_count(int Depth, unsigned int DensityPermille);
	unsigned int rk_enemy_scale_permille(int Depth);

	// The Seal
	int rk_ward_threshold(int Depth);
	int rk_ward_breaks(int Depth, int Momentum);
}

/** Blueprint-visible wrapper so designers can reach the kernel from graphs. */
UENUM(BlueprintType)
enum class ERiderArcana : uint8
{
	None    = 0 UMETA(DisplayName = "None"),
	Ember   = 1 UMETA(DisplayName = "Ember"),
	Verdure = 2 UMETA(DisplayName = "Verdure"),
	Rime    = 3 UMETA(DisplayName = "Rime"),
	Umbra   = 4 UMETA(DisplayName = "Umbra"),
	Aether  = 5 UMETA(DisplayName = "Aether"),
};

UENUM(BlueprintType)
enum class ERiderGait : uint8
{
	Even  = 0 UMETA(DisplayName = "Even"),
	Burst = 1 UMETA(DisplayName = "Burst"),
	Surge = 2 UMETA(DisplayName = "Surge"),
	Grind = 3 UMETA(DisplayName = "Grind"),
};
