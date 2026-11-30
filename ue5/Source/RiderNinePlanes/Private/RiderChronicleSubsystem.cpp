// Copyright (c) 2026 Douglas P. Stoothoff.
//
// The native Chronicle. Mirrors live/src/chronicle.js line for line in intent:
// a fixed spine of nine stanchions, procedural flesh drawn from the run seed,
// and a record stamped as the run actually happens.

#include "RiderChronicleSubsystem.h"
#include "RiderKernel.h"

#define LOCTEXT_NAMESPACE "RiderChronicle"

namespace
{
	// The prior riders. Same list as the web build, same order — so the same
	// seed names the same ghost in both games.
	static const TCHAR* kPriorRiders[] = {
		TEXT("Vessa of the Long Rein"), TEXT("Korrin Ninefold"), TEXT("the Rider Bramwell"),
		TEXT("Ashet the Unhorsed"), TEXT("Dunmar Coldspur"), TEXT("the Cavalier Ilse"),
		TEXT("Roskan Two-Saddles"), TEXT("the Rider Without A Chapter"), TEXT("Peryn the Second-Fastest"),
		TEXT("Old Garrow"), TEXT("the Rider Whose Name Was Struck"), TEXT("Sabra of the Broken Lance"),
	};

	static const TCHAR* kOmens[] = {
		TEXT("You feel this plane has been ridden recently, and badly."),
		TEXT("You feel there is something here that does not want to be arrived at."),
		TEXT("You feel the stanchion nearby. It hums when you move fast."),
		TEXT("You feel watched by something that is counting your speed."),
		TEXT("You feel nothing at all, which is worse."),
		TEXT("You feel a lance was broken here, and not long ago."),
	};
}

void URiderChronicleSubsystem::Initialize(FSubsystemCollectionBase& Collection)
{
	Super::Initialize(Collection);
	BuildSpine();
}

void URiderChronicleSubsystem::BuildSpine()
{
	Stanchions.Reset();

	auto Add = [this](const TCHAR* PlaneId, const TCHAR* Name, const TCHAR* Set, const TCHAR* Loosens)
	{
		FRiderStanchion S;
		S.PlaneId = FName(PlaneId);
		S.Name = FText::FromString(Name);
		S.SetAccount = FText::FromString(Set);
		S.Loosens = FText::FromString(Loosens);
		Stanchions.Add(MoveTemp(S));
	};

	Add(TEXT("material"), TEXT("The Turf Stanchion"),
		TEXT("driven through open grass, where anyone could see it and no one did"),
		TEXT("The grass lies flat for a league. Something enormous has shifted."));
	Add(TEXT("fire"), TEXT("The Cinder Stanchion"),
		TEXT("sunk in a magma sea, on the theory that nothing would go looking"),
		TEXT("The Wastes draw breath. Ash begins to fall the wrong way."));
	Add(TEXT("frost"), TEXT("The Rime Stanchion"),
		TEXT("frozen into a glacier that was supposed to last forever"),
		TEXT("A crack runs the length of the Expanse, and does not stop."));
	Add(TEXT("shadow"), TEXT("The Umbral Stanchion"),
		TEXT("hidden inside a shadow, which is exactly as clever as it sounds"),
		TEXT("Every shadow in the Reach turns to face the same direction."));
	Add(TEXT("verdant"), TEXT("The Green Stanchion"),
		TEXT("grown over on purpose, so that the wood itself would guard it"),
		TEXT("The Snarl unknots. Old paths reappear that nobody wants."));
	Add(TEXT("caverns"), TEXT("The Deep Stanchion"),
		TEXT("placed below the last cavern, past where anyone digs"),
		TEXT("Something very large stops digging, and starts listening."));
	Add(TEXT("bureau"), TEXT("The Filed Stanchion"),
		TEXT("entered into the register, and thereby considered handled"),
		TEXT("A clerk stamps a form. The form was the stanchion."));
	Add(TEXT("nodes"), TEXT("The Node Stanchion"),
		TEXT("wedged into raw arcana, where the power would keep it fed"),
		TEXT("The Nodes discharge all at once. The sky is briefly a diagram."));
	Add(TEXT("seal"), TEXT("The Ninth"),
		TEXT("struck last, by a rider whose name was taken out of the record"),
		TEXT("This one you strike yourself. There is no ninth chronicler."));

	checkf(Stanchions.Num() == (int32)rk_plane_count(),
		TEXT("Stanchion count must equal the kernel's plane count (%u)."), rk_plane_count());
}

void URiderChronicleSubsystem::BeginRun(int32 InRunSeed)
{
	RunSeed = InRunSeed;
	StanchionsBroken = 0;
	Entries.Reset();
	for (FRiderStanchion& S : Stanchions) { S.bBroken = false; }

	Rng.Initialize(RunSeed);

	const int32 RiderIdx = Rng.RandRange(0, UE_ARRAY_COUNT(kPriorRiders) - 1);
	PriorRiderName = FText::FromString(kPriorRiders[RiderIdx]);
	PriorRiderReached = Rng.RandRange(3, 8);

	Stamp(TEXT("prologue"), FText::Format(
		LOCTEXT("Prologue", "Nine stanchions hold the Seal. Before you, {0} reached {1}."),
		PriorRiderName, FText::AsNumber(PriorRiderReached)));
}

TArray<FText> URiderChronicleSubsystem::Arrive(FName PlaneId, int32 Depth)
{
	TArray<FText> Out;
	const int32 Idx = FMath::Clamp(Depth - 1, 0, Stanchions.Num() - 1);
	const FRiderStanchion& S = Stanchions[Idx];

	Out.Add(S.Name);
	Out.Add(S.SetAccount);
	Out.Add(FText::GetEmpty());
	Out.Add(FText::FromString(kOmens[Rng.RandRange(0, UE_ARRAY_COUNT(kOmens) - 1)]));
	// The ward's speed requirement is the mechanical statement of the plot, and
	// it comes from the shared kernel — never re-derived here.
	Out.Add(FText::Format(
		LOCTEXT("Ward", "This ward yields only to a charge of speed {0} or better."),
		FText::AsNumber(rk_ward_threshold(Depth))));

	Stamp(TEXT("arrive"), FText::Format(LOCTEXT("Arrived", "{0}: {1}"),
		FText::AsNumber(Depth), S.Name));
	return Out;
}

bool URiderChronicleSubsystem::BreakStanchion(int32 Depth, int32 Momentum, FText& OutAccount)
{
	const int32 Idx = FMath::Clamp(Depth - 1, 0, Stanchions.Num() - 1);
	if (Stanchions[Idx].bBroken)
	{
		OutAccount = LOCTEXT("AlreadyBroken", "This stanchion is already loose.");
		return false;
	}
	if (rk_ward_breaks(Depth, Momentum) == 0)
	{
		OutAccount = FText::Format(
			LOCTEXT("TooSlow", "Too slow. The ward wants speed {0}; you struck at {1}."),
			FText::AsNumber(rk_ward_threshold(Depth)), FText::AsNumber(Momentum));
		return false;
	}

	Stanchions[Idx].bBroken = true;
	++StanchionsBroken;
	OutAccount = Stanchions[Idx].Loosens;
	Stamp(TEXT("stanchion"), OutAccount);
	return true;
}

void URiderChronicleSubsystem::Stamp(FName Kind, const FText& Text)
{
	FRiderChronicleEntry E;
	E.Kind = Kind;
	E.Text = Text;
	Entries.Add(MoveTemp(E));
	if (Entries.Num() > 120) { Entries.RemoveAt(0); }
}

TArray<FText> URiderChronicleSubsystem::Epilogue(bool bReachedSeal) const
{
	TArray<FText> Out;
	if (bReachedSeal)
	{
		Out.Add(LOCTEXT("SealStruck", "THE NINTH STANCHION IS STRUCK."));
		Out.Add(LOCTEXT("SealAfter",
			"Whatever the Seal held, it is no longer held. The chroniclers will "
			"argue for a century about whether that was the right call."));
		return Out;
	}

	Out.Add(FText::Format(LOCTEXT("Tally", "{0} of nine stanchions loosened."),
		FText::AsNumber(StanchionsBroken)));
	Out.Add(FText::Format(LOCTEXT("Compare", "{0} managed {1}."),
		PriorRiderName, FText::AsNumber(PriorRiderReached)));
	Out.Add(StanchionsBroken > PriorRiderReached
		? LOCTEXT("Better", "You did better. The record will say otherwise.")
		: StanchionsBroken == PriorRiderReached
			? LOCTEXT("Tie", "Exactly as far. The chroniclers love a tie; nobody else does.")
			: LOCTEXT("Worse", "Not as far. There is no shame in it, and no song either."));
	return Out;
}

#undef LOCTEXT_NAMESPACE
