// Copyright (c) 2026 Douglas P. Stoothoff.
//
// RiderTypes.h — the data shapes shared with the web client.
//
// Every Id here is a STABLE ID matching the browser build exactly
// (live/src/data.js). Display strings may change freely; ids may not. That
// discipline is what lets a save, a Chronicle entry or a bridge JSON row cross
// between the two builds without translation.

#pragma once

#include "CoreMinimal.h"
#include "Engine/DataTable.h"
#include "RiderKernel.h"
#include "RiderTypes.generated.h"

/** One of the 24 mounts. Mirrors MOUNTS[] in live/src/data.js. */
USTRUCT(BlueprintType)
struct FRiderMountRow : public FTableRowBase
{
	GENERATED_BODY()

	/** Stable id — 'courser', 'wardrake', 'behemoth'… Never renamed. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	FName Id;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	FText DisplayName;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	ERiderArcana Arcana = ERiderArcana::Verdure;

	/** How momentum accrues. The Fire-Emblem-style class-identity knob. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	ERiderGait Gait = ERiderGait::Even;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	int32 Hp = 34;

	/** Momentum ceiling. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	int32 MomMax = 5;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	int32 SpellPow = 2;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	int32 Cost = 0;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	int32 Tier = 0;

	/** The plane whose stables breed it. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	FName HomePlane;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	FText Blurb;

	/** Soft path to the portrait; the web build's .webp has a native twin. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Mount")
	FSoftObjectPath Portrait;
};

/** One of the nine planes — that is, one of the nine stanchions of the Seal. */
USTRUCT(BlueprintType)
struct FRiderPlaneRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	FName Id;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	FText DisplayName;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	ERiderArcana Arcana = ERiderArcana::Verdure;

	/** 1..9 — descent order, and the stanchion index. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	int32 Depth = 1;

	/** Foe-density multiplier, in permille, fed straight to rk_enemy_count. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	int32 DensityPermille = 1000;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	FLinearColor Accent = FLinearColor::White;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	FLinearColor Tint = FLinearColor::Black;

	/** The Angband-style level feeling shown on arrival. */
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	FText Feeling;

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Plane")
	TArray<FName> EnemyIds;
};

/** A foe archetype. Mirrors ENEMIES in live/src/data.js. */
USTRUCT(BlueprintType)
struct FRiderEnemyRow : public FTableRowBase
{
	GENERATED_BODY()

	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") FName Id;
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") FText DisplayName;
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") ERiderArcana Arcana = ERiderArcana::None;
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") int32 Hp = 8;
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") int32 Atk = 3;
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") int32 Xp = 4;
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") int32 Essence = 1;
	UPROPERTY(EditAnywhere, BlueprintReadOnly, Category = "Enemy") bool bConductive = false;
};

/**
 * The live run state. Deliberately a mirror of the browser's run fields so a
 * save written by either build is legible to the other.
 */
USTRUCT(BlueprintType)
struct FRiderRunState
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 RunSeed = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Depth = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Level = 1;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Xp = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Essence = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Kills = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Grazes = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Score = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 Momentum = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") int32 StanchionsBroken = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Run") FName MountId;
	UPROPERTY(BlueprintReadOnly, Category = "Run") TSet<FName> Achievements;
	UPROPERTY(BlueprintReadOnly, Category = "Run") TSet<FName> Relics;
};
