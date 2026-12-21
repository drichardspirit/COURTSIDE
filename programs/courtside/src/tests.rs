use super::*;

fn room() -> Room {
    let mut r = Room::try_deserialize_unchecked(&mut &[0u8; 320][..]).unwrap();
    r.players[1] = Pubkey::new_unique();
    r.entry = 100;
    r.expires = 2000;
    assert!(r.apply(0, 1, 4, 0, 0, 1000, 100).is_err());
    r.routed = true;
    r.apply(0, 1, 4, 0, 0, 1000, 100).unwrap();
    assert_eq!(r.end, 0);
    r.apply(1, 1, 4, 0, 0, 1010, 101).unwrap();
    assert_eq!(r.end, 161);
    r
}
#[test]
fn rejects_replays_limits_motion_and_checks_possession() {
    let mut r = room();
    assert!(r.apply(0, 1, 0, 10, 10, 1100, 102).is_err());
    r.apply(0, 2, 0, 30000, 0, 1100, 102).unwrap();
    assert_eq!(r.pos[0][0], 125);
    assert!(r.apply(1, 2, 2, 0, 0, 1150, 103).is_err());
}
#[test]
fn defender_can_block() {
    let mut r = room();
    r.apply(0, 2, 1, 0, 0, 1100, 102).unwrap();
    r.apply(1, 2, 3, 0, 0, 1150, 102).unwrap();
    r.apply(0, 3, 2, 0, 0, 1168, 103).unwrap();
    assert_eq!(r.score, [0, 0]);
    assert_eq!(r.owner, 1);
}
#[test]
fn sudden_death_is_final() {
    let mut r = room();
    r.turn = 160;
    r.apply(0, 2, 1, 0, 0, 7100, 161).unwrap();
    r.apply(0, 3, 2, 0, 0, 7168, 162).unwrap();
    assert_eq!(r.points, [200, 0]);
    assert_eq!(r.winner, 1);
    assert!(r.apply(1, 4, 4, 0, 0, 7300, 163).is_err());
}
#[test]
fn clock_pays_the_leader() {
    let mut r = room();
    r.score = [2, 4];
    r.apply(0, 2, 4, 0, 0, 7100, 161).unwrap();
    assert_eq!(r.points, [0, 200]);
    assert_eq!(r.winner, 2);
}
