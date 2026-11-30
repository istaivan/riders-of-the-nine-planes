// Copyright (c) 2026 Douglas P. Stoothoff.
using UnrealBuildTool;
using System.Collections.Generic;

public class RiderNinePlanesEditorTarget : TargetRules
{
	public RiderNinePlanesEditorTarget(TargetInfo Target) : base(Target)
	{
		Type = TargetType.Editor;
		DefaultBuildSettings = BuildSettingsVersion.V7;
		IncludeOrderVersion = EngineIncludeOrderVersion.Unreal5_8;
		// Installed (Epic launcher) Engine: do not use Unique. Shared + override.
		bOverrideBuildEnvironment = true;
		ExtraModuleNames.Add("RiderNinePlanes");
	}
}
