//! The Zig graft's single translation unit.
//!
//! Zig compiles one root file and follows its imports, so the graft is
//! assembled here rather than by passing a file list. Each module is
//! referenced so its `export fn`s are emitted; without the reference the
//! compiler would correctly discard a module nothing uses.
const std = @import("std");

pub const ground = @import("ground.zig");
pub const seams = @import("seams.zig");
pub const survey = @import("survey.zig");
pub const march = @import("march.zig");
pub const roads = @import("roads.zig");
pub const reach = @import("reach.zig");
pub const gates = @import("gates.zig");
pub const works = @import("works.zig");

comptime {
    _ = ground;
    _ = seams;
    _ = survey;
    _ = march;
    _ = roads;
    _ = reach;
    _ = gates;
    _ = works;
}
