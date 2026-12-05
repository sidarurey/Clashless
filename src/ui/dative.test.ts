import { describe, expect, it } from 'vitest';
import { withDative } from './format.ts';

describe('withDative: sayının okunuşuna göre yönelme eki', () => {
  it.each([
    [1, "1'e"],
    [2, "2'ye"],
    [3, "3'e"],
    [4, "4'e"],
    [5, "5'e"],
    [6, "6'ya"],
    [7, "7'ye"],
    [8, "8'e"],
    [9, "9'a"],
    [10, "10'a"],
    [11, "11'e"],
    [20, "20'ye"],
    [30, "30'a"],
    [40, "40'a"],
    [50, "50'ye"],
    [60, "60'a"],
    [70, "70'e"],
    [80, "80'e"],
    [90, "90'a"],
    [100, "100'e"],
    [126, "126'ya"],
    [200, "200'e"],
  ])('%i → %s', (n, s) => expect(withDative(n)).toBe(s));
});
