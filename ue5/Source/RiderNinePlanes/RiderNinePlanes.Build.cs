// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;

public class RiderNinePlanes : ModuleRules
{
	public RiderNinePlanes(ReadOnlyTargetRules Target) : base(Target)
	{
		PCHUsage = PCHUsageMode.UseExplicitOrSharedPCHs;

		// Private/rider_kernel.c is the SAME C99 file the browser compiles to
		// wasm32 (tools/wasm/rider_kernel.c). Compiling it in-module is what
		// makes the two builds agree by construction rather than by discipline.
		CStandard   = CStandardVersion.C99;
		CppStandard = CppStandardVersion.Cpp20;

		PublicDependencyModuleNames.AddRange(new string[] {
			"Core", "CoreUObject", "Engine", "InputCore", "EnhancedInput"
		});

		PrivateDependencyModuleNames.AddRange(new string[] { "Json", "JsonUtilities" });
	}
}
