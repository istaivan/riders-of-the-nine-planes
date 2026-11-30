using System.Runtime.InteropServices.JavaScript;
using System.Runtime.Versioning;

namespace Rider;

/// <summary>
/// Save-schema and Register catalog numbers. The same job the UE5 C# build
/// scripts do for DataTables, done here for the browser zip.
/// </summary>
[SupportedOSPlatform("browser")]
public static partial class Catalog
{
    [JSExport]
    public static int SchemaVersion() => 2;

    [JSExport]
    public static int RegisterProgress(int earned, int total)
    {
        if (total <= 0) return 0;
        if (earned < 0) earned = 0;
        if (earned > total) earned = total;
        return (earned * 1000) / total;
    }

    [JSExport]
    public static int ArtifactId(int seed, int depth, int affix)
    {
        unchecked
        {
            uint x = (uint)seed ^ (uint)(depth * 374761393) ^ (uint)(affix * 668265263);
            x *= 2246822519u;
            x ^= x >> 15;
            return (int)(x & 0x7fffffff);
        }
    }

    [JSExport]
    public static int SlotValid(int nameLen, int schema)
    {
        if (nameLen < 1 || nameLen > 12) return 0;
        if (schema < 1 || schema > 8) return 0;
        return 1;
    }

    [JSExport]
    public static int BondCap() => 3;

    [JSExport]
    public static int RiderPoints() => 18;

    [JSExport]
    public static int NinePoints() => 9;

    [JSExport]
    public static int RosterSize() => 96;

    [JSExport]
    public static int FeedPomp(int enthusiasm, int omniN)
    {
        if (enthusiasm <= 0) return 0;
        int g = enthusiasm >= 19 ? 3 : enthusiasm >= 11 ? 2 : 1;
        if (omniN >= 3)
        {
            g += 1;
            if (g > 3) g = 3;
        }
        return g;
    }

    [JSExport]
    public static int LoreKindCount() => 12;

    [JSExport]
    public static int FeatCount() => 96;

    /// <summary>
    /// THE CLIENTELA BAND. Twin of live/src/regard.js clientelaBand and
    /// go/regard.go. One number for lean → join / leave. JS mutates the
    /// site; this is the query LINQ would filter a Roll on.
    /// 2 join, 1 lean-join, 0 none, -1 lean-leave, -2 leave.
    /// </summary>
    [JSExport]
    public static int ClientelaBand(int regard, int seated)
    {
        if (regard >= 6) return seated != 0 ? 2 : 1;
        if (regard >= 4) return 1;
        if (regard <= -3) return -2;
        if (regard <= 0) return -1;
        return 0;
    }

    /// <summary>
    /// v6.93 — A lord is a huge Yes on a NEUTRAL hall; an odious oath is not.
    /// Twin of live/src/regard.js lordPressJoinAt and go/regard.go PressJoinAt.
    /// fit: -1 odious, 0 plain, 1 kin. sworn 0/1. game 0..16.
    /// </summary>
    [JSExport]
    public static int PressJoinAt(int green, int scale, int regard, int fit, int game, int sworn)
    {
        if (green < 0) green = 0; if (green > 2) green = 2;
        if (scale < 0) scale = 0; if (scale > 3) scale = 3;
        int[,] demand = {
            { 40, 26, 18, 12 },
            { 28, 18, 12, 8 },
            { 20, 12, 8, 6 },
        };
        int cut = demand[green, scale];
        if (sworn != 0)
        {
            if (fit < 0) { cut -= 28; if (cut < 1) cut = 1; }
            else { cut += 50; if (fit > 0) cut += 8; }
        }
        if (regard < -12) regard = -12; if (regard > 8) regard = 8;
        cut += regard;
        if (game < 0) game = 0; if (game > 16) game = 16;
        cut += game;
        if (cut < 1) return 1;
        if (cut > 99) return 99;
        return cut;
    }

    [JSExport]
    public static int LordPressJoinAt(int green, int scale, int regard)
        => PressJoinAt(green, scale, regard, 0, 0, 1);

    [JSExport]
    public static string LordPressVerdictAt(int salt, int green, int scale, int regard)
    {
        int cut = LordPressJoinAt(green, scale, regard);
        int r = salt % 100;
        if (r < 0) r = ((-r) % 100);
        if (r >= cut) return "lean";
        int warmAt = cut - 7; if (warmAt < 0) warmAt = 0;
        int joinAt = cut - 1; if (joinAt < warmAt) joinAt = warmAt;
        if (r < warmAt) return "join-warm";
        if (r < joinAt) return "join";
        return "join-cold";
    }

    [JSExport]
    public static string LordPressVerdict(int salt) => LordPressVerdictAt(salt, 0, 0, 0);
}

public static class Program
{
    public static void Main() { }
}
