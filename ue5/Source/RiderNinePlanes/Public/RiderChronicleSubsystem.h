// Copyright (c) 2026 Douglas P. Stoothoff.
//
// RiderChronicleSubsystem.h — the macro plot, natively.
//
// The UE5 twin of live/src/chronicle.js. Same nine stanchions, same spine, same
// stable ids; the procedural flesh is generated from the same run seed, so a
// seed typed into either build produces the same Seal-setter, the same prior
// rider, and the same fate.

#pragma once

#include "CoreMinimal.h"
#include "Subsystems/GameInstanceSubsystem.h"
#include "RiderTypes.h"
#include "RiderChronicleSubsystem.generated.h"

/** One of the nine stanchions of the Seal. */
USTRUCT(BlueprintType)
struct FRiderStanchion
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") FName PlaneId;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") FText Name;
	/** How it was set — the chronicler's account. */
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") FText SetAccount;
	/** What the world does when it loosens. */
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") FText Loosens;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") bool bBroken = false;
};

/** A line stamped into the record as the run actually happens. */
USTRUCT(BlueprintType)
struct FRiderChronicleEntry
{
	GENERATED_BODY()

	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") FName Kind;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") FText Text;
};

UCLASS()
class RIDERNINEPLANES_API URiderChronicleSubsystem : public UGameInstanceSubsystem
{
	GENERATED_BODY()

public:
	virtual void Initialize(FSubsystemCollectionBase& Collection) override;

	/** Begin a run. The seed drives the whole procedural history. */
	UFUNCTION(BlueprintCallable, Category = "Rider|Chronicle")
	void BeginRun(int32 InRunSeed);

	/** Called on arrival at a plane; returns the arrival text block. */
	UFUNCTION(BlueprintCallable, Category = "Rider|Chronicle")
	TArray<FText> Arrive(FName PlaneId, int32 Depth);

	/**
	 * Loosen a stanchion. Only succeeds if the charge was fast enough —
	 * the threshold comes from the shared kernel (rk_ward_breaks), so the
	 * native and browser builds gate the macro plot identically.
	 */
	UFUNCTION(BlueprintCallable, Category = "Rider|Chronicle")
	bool BreakStanchion(int32 Depth, int32 Momentum, FText& OutAccount);

	UFUNCTION(BlueprintCallable, Category = "Rider|Chronicle")
	void Stamp(FName Kind, const FText& Text);

	UFUNCTION(BlueprintPure, Category = "Rider|Chronicle")
	int32 GetStanchionsBroken() const { return StanchionsBroken; }

	UFUNCTION(BlueprintPure, Category = "Rider|Chronicle")
	const TArray<FRiderChronicleEntry>& GetEntries() const { return Entries; }

	/** The closing lines, at death or at the Ninth. */
	UFUNCTION(BlueprintCallable, Category = "Rider|Chronicle")
	TArray<FText> Epilogue(bool bReachedSeal) const;

protected:
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") TArray<FRiderStanchion> Stanchions;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") TArray<FRiderChronicleEntry> Entries;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") int32 RunSeed = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") int32 StanchionsBroken = 0;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") FText PriorRiderName;
	UPROPERTY(BlueprintReadOnly, Category = "Chronicle") int32 PriorRiderReached = 0;

private:
	void BuildSpine();
	FRandomStream Rng;
};
